package com.petscare.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "payment_audit_logs")
public class PaymentAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transaction_id", nullable = false, length = 120)
    private String transactionId;

    @Column(name = "entity_type", nullable = false, length = 30)
    private String entityType;

    @Column(name = "entity_id", nullable = false)
    private Integer entityId;

    @Column(name = "previous_state", length = 30)
    private String previousState;

    @Column(name = "new_state", nullable = false, length = 30)
    private String newState;

    @Column(name = "amount", nullable = false)
    private Double amount;

    @Column(name = "gateway_val_id", length = 120)
    private String gatewayValId;

    @Column(name = "raw_payload", columnDefinition = "JSON")
    private String rawPayload;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setTransactionId(String transactionId) { this.transactionId = transactionId; }
    public void setEntityType(String entityType) { this.entityType = entityType; }
    public void setEntityId(Integer entityId) { this.entityId = entityId; }
    public void setPreviousState(String previousState) { this.previousState = previousState; }
    public void setNewState(String newState) { this.newState = newState; }
    public void setAmount(Double amount) { this.amount = amount; }
    public void setGatewayValId(String gatewayValId) { this.gatewayValId = gatewayValId; }
    public void setRawPayload(String rawPayload) { this.rawPayload = rawPayload; }
}
