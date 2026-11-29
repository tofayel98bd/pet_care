package com.petscare.controller;

import com.petscare.dto.EmergencyDtos.CursorPage;
import com.petscare.dto.ShopOrderDtos.*;
import com.petscare.service.ShopOrderV1Service;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class ShopOrderV1Controller {

    private final ShopOrderV1Service service;

    public ShopOrderV1Controller(ShopOrderV1Service service) {
        this.service = service;
    }

    @GetMapping("/shop/products")
    public ResponseEntity<CursorPage<ProductDto>> listProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Integer cursor,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(service.listProducts(category, cursor, limit));
    }

    @PostMapping("/admin/products")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProductDto> createProduct(@Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createProduct(request));
    }

    @PostMapping("/orders")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<OrderResponse> createOrder(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateOrderRequest request,
            Authentication auth) {
        Integer customerId = (Integer) auth.getDetails();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createOrder(request, customerId, idempotencyKey));
    }

    @GetMapping("/orders/my")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<CursorPage<OrderResponse>> myOrders(
            @RequestParam(required = false) Integer cursor,
            @RequestParam(defaultValue = "20") int limit,
            Authentication auth) {
        Integer customerId = (Integer) auth.getDetails();
        return ResponseEntity.ok(service.myOrders(customerId, cursor, limit));
    }

    @PostMapping("/payments/ipn")
    public ResponseEntity<Map<String, Object>> sslCommerzIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(service.processIpn(params));
    }
}
