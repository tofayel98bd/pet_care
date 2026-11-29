package com.petscare.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;
import java.util.List;

public final class ShopOrderDtos {

    private ShopOrderDtos() {}

    public record ProductDto(
            Integer id,
            String name,
            String category,
            Double price,
            Integer quantity,
            String mediaKey,
            String description,
            LocalDateTime addedDate
    ) {}

    public record CreateProductRequest(
            @NotBlank @Size(max = 150) String name,
            @NotBlank @Size(max = 100) String category,
            @NotNull @Positive Double price,
            @NotNull @Min(0) Integer quantity,
            @Size(max = 255) String mediaKey,
            @Size(max = 500) String description
    ) {}

    public record OrderItemRequest(
            @NotNull Integer productId,
            @NotNull @Min(1) @Max(100) Integer quantity
    ) {}

    public record CreateOrderRequest(
            @NotBlank @Size(max = 150) String customerName,
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(max = 255) String location,
            @NotBlank @Pattern(regexp = "COD|SSLCommerz", message = "paymentMethod must be COD or SSLCommerz")
            String paymentMethod,
            @NotEmpty @Valid List<OrderItemRequest> items
    ) {}

    public record OrderResponse(
            Integer id,
            String transactionId,
            Double totalAmount,
            String status,
            String paymentMethod,
            String paymentStatus,
            String gatewayUrl,
            LocalDateTime orderDate
    ) {}
}
