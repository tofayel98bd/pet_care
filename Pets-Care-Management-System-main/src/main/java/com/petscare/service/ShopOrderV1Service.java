package com.petscare.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.petscare.dto.EmergencyDtos.CursorPage;
import com.petscare.dto.ShopOrderDtos.*;
import com.petscare.entity.IdempotencyKey;
import com.petscare.entity.Order;
import com.petscare.entity.PaymentAuditLog;
import com.petscare.entity.Product;
import com.petscare.repository.IdempotencyKeyRepository;
import com.petscare.repository.OrderRepository;
import com.petscare.repository.PaymentAuditLogRepository;
import com.petscare.repository.ProductRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ShopOrderV1Service {

    private final ProductRepository productRepo;
    private final OrderRepository orderRepo;
    private final IdempotencyKeyRepository idempotencyRepo;
    private final PaymentAuditLogRepository auditLogRepo;
    private final SSLCommerzService sslCommerzService;
    private final ObjectMapper objectMapper;

    public ShopOrderV1Service(
            ProductRepository productRepo,
            OrderRepository orderRepo,
            IdempotencyKeyRepository idempotencyRepo,
            PaymentAuditLogRepository auditLogRepo,
            SSLCommerzService sslCommerzService,
            ObjectMapper objectMapper) {
        this.productRepo = productRepo;
        this.orderRepo = orderRepo;
        this.idempotencyRepo = idempotencyRepo;
        this.auditLogRepo = auditLogRepo;
        this.sslCommerzService = sslCommerzService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "shop_products", key = "#category + ':' + #cursor + ':' + #limit")
    public CursorPage<ProductDto> listProducts(String category, Integer cursor, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        String cat = (category != null && !category.isBlank()) ? category.trim() : null;
        List<Product> rows = productRepo.findCursor(cat, cursor, PageRequest.of(0, safeLimit + 1));
        boolean hasMore = rows.size() > safeLimit;
        List<Product> pageRows = hasMore ? rows.subList(0, safeLimit) : rows;
        List<ProductDto> items = pageRows.stream()
                .map(p -> new ProductDto(p.getId(), p.getName(), p.getCategory(), p.getPrice(),
                        p.getQuantity(), p.getMediaKey(), p.getDescription(), p.getAddedDate()))
                .toList();
        Integer nextCursor = hasMore && !pageRows.isEmpty() ? pageRows.get(pageRows.size() - 1).getId() : null;
        return new CursorPage<>(items, nextCursor, hasMore);
    }

    @Transactional
    @CacheEvict(value = "shop_products", allEntries = true)
    public ProductDto createProduct(CreateProductRequest req) {
        Product p = new Product();
        p.setName(req.name().trim());
        p.setCategory(req.category().trim());
        p.setPrice(req.price());
        p.setQuantity(req.quantity());
        p.setMediaKey(req.mediaKey());
        p.setDescription(req.description());
        Product saved = productRepo.save(p);
        return new ProductDto(saved.getId(), saved.getName(), saved.getCategory(), saved.getPrice(),
                saved.getQuantity(), saved.getMediaKey(), saved.getDescription(), saved.getAddedDate());
    }

    @Transactional
    @CacheEvict(value = "shop_products", allEntries = true)
    public OrderResponse createOrder(CreateOrderRequest req, Integer customerId, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key header is required");
        }

        String reqHash = sha256(serialize(req));
        String path = "/api/v1/orders";
        Optional<IdempotencyKey> existingKey = idempotencyRepo.findByIdempotencyKeyAndRequestPath(idempotencyKey, path);
        if (existingKey.isPresent()) {
            IdempotencyKey key = existingKey.get();
            if (!reqHash.equals(key.getRequestHash())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency-Key reused with different payload");
            }
            return deserialize(key.getResponseBody(), OrderResponse.class);
        }

        // Batch-load all requested products (Server-Side Truth)
        List<Integer> productIds = req.items().stream().map(OrderItemRequest::productId).distinct().toList();
        Map<Integer, Product> productMap = productRepo.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        double serverTotal = 0.0;
        List<Map<String, Object>> lineItems = new ArrayList<>();

        for (OrderItemRequest item : req.items()) {
            Product product = productMap.get(item.productId());
            if (product == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found: " + item.productId());
            }
            if (product.getQuantity() < item.quantity()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Insufficient stock for product: " + product.getName());
            }
            product.setQuantity(product.getQuantity() - item.quantity());
            productRepo.save(product);

            double lineTotal = product.getPrice() * item.quantity();
            serverTotal += lineTotal;
            lineItems.add(Map.of(
                    "productId", product.getId(),
                    "name", product.getName(),
                    "unitPrice", product.getPrice(),
                    "quantity", item.quantity()
            ));
        }

        String tranId = "ORD_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
        Order order = new Order();
        order.setCustomerId(customerId);
        order.setCustomerName(req.customerName().trim());
        order.setPhone(req.phone().trim());
        order.setLocation(req.location().trim());
        order.setItems(serialize(lineItems));
        order.setTotalAmount(serverTotal);
        order.setTransactionId(tranId);
        order.setPaymentMethod(req.paymentMethod());

        String gatewayUrl = null;
        if ("SSLCommerz".equals(req.paymentMethod())) {
            order.setPaymentStatus("PENDING");
            order.setStatus("PENDING");
            order = orderRepo.save(order);
            try {
                gatewayUrl = sslCommerzService.initiatePayment(order);
            } catch (RuntimeException ex) {
                // Keep order PENDING if gateway config is missing in dev; caller can see gatewayUrl=null
                gatewayUrl = null;
            }
        } else {
            order.setPaymentStatus("PENDING");
            order.setStatus("PROCESSING");
            order = orderRepo.save(order);
        }

        appendAuditLog(tranId, "ORDER", order.getId(), null, order.getPaymentStatus(), serverTotal, null, null);

        OrderResponse response = new OrderResponse(
                order.getId(), order.getTransactionId(), order.getTotalAmount(),
                order.getStatus(), order.getPaymentMethod(), order.getPaymentStatus(),
                gatewayUrl, order.getOrderDate());

        IdempotencyKey savedKey = new IdempotencyKey();
        savedKey.setIdempotencyKey(idempotencyKey);
        savedKey.setRequestPath(path);
        savedKey.setRequestHash(reqHash);
        savedKey.setResponseStatus(HttpStatus.CREATED.value());
        savedKey.setResponseBody(serialize(response));
        savedKey.setExpiresAt(Instant.now().plus(24, ChronoUnit.HOURS));
        idempotencyRepo.save(savedKey);

        return response;
    }

    @Transactional(readOnly = true)
    public CursorPage<OrderResponse> myOrders(Integer customerId, Integer cursor, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        List<Order> rows = orderRepo.findCursorByCustomerId(customerId, cursor, PageRequest.of(0, safeLimit + 1));
        boolean hasMore = rows.size() > safeLimit;
        List<Order> pageRows = hasMore ? rows.subList(0, safeLimit) : rows;
        List<OrderResponse> items = pageRows.stream()
                .map(o -> new OrderResponse(o.getId(), o.getTransactionId(), o.getTotalAmount(),
                        o.getStatus(), o.getPaymentMethod(), o.getPaymentStatus(), null, o.getOrderDate()))
                .toList();
        Integer nextCursor = hasMore && !pageRows.isEmpty() ? pageRows.get(pageRows.size() - 1).getId() : null;
        return new CursorPage<>(items, nextCursor, hasMore);
    }

    @Transactional
    public Map<String, Object> processIpn(Map<String, String> params) {
        String tranId = params.get("tran_id");
        String valId = params.get("val_id");
        String status = params.get("status");

        if (tranId == null || tranId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing tran_id");
        }

        Order order = orderRepo.findByTransactionId(tranId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        String prevState = order.getPaymentStatus();
        if ("SUCCESS".equalsIgnoreCase(prevState)) {
            return Map.of("status", "ALREADY_PROCESSED", "transactionId", tranId);
        }

        boolean valid = ("VALID".equalsIgnoreCase(status) || "VALIDATED".equalsIgnoreCase(status))
                && valId != null && sslCommerzService.validatePayment(valId);

        String newState = valid ? "SUCCESS" : "FAILED";
        order.setPaymentStatus(newState);
        order.setStatus(valid ? "PROCESSING" : "FAILED");
        orderRepo.save(order);

        appendAuditLog(tranId, "ORDER", order.getId(), prevState, newState,
                order.getTotalAmount(), valId, serialize(params));

        return Map.of("status", newState, "transactionId", tranId);
    }

    private void appendAuditLog(String tranId, String entityType, Integer entityId,
                                String prevState, String newState, Double amount,
                                String valId, String rawPayload) {
        PaymentAuditLog log = new PaymentAuditLog();
        log.setTransactionId(tranId);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setPreviousState(prevState);
        log.setNewState(newState);
        log.setAmount(amount);
        log.setGatewayValId(valId);
        log.setRawPayload(rawPayload);
        auditLogRepo.save(log);
    }

    private String serialize(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Serialization failed", e);
        }
    }

    private <T> T deserialize(String json, Class<T> clazz) {
        try {
            return objectMapper.readValue(json, clazz);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Deserialization failed", e);
        }
    }

    private String sha256(String value) {
        try {
            byte[] hashed = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
