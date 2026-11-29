package com.petscare.controller;

import com.petscare.entity.Donation;
import com.petscare.entity.PaymentAuditLog;
import com.petscare.repository.DonationRepository;
import com.petscare.repository.PaymentAuditLogRepository;
import com.petscare.service.SSLCommerzService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class DonationV1Controller {

    private final DonationRepository donationRepo;
    private final PaymentAuditLogRepository auditRepo;
    private final SSLCommerzService sslCommerzService;

    public DonationV1Controller(
            DonationRepository donationRepo,
            PaymentAuditLogRepository auditRepo,
            SSLCommerzService sslCommerzService) {
        this.donationRepo = donationRepo;
        this.auditRepo = auditRepo;
        this.sslCommerzService = sslCommerzService;
    }

    public record CreateDonationRequest(
            @NotBlank @Size(max = 150) String donorName,
            @NotBlank @Size(max = 30) String phone,
            @NotNull @Positive Double amount,
            @NotBlank @Size(max = 255) String purpose
    ) {}

    public record DonationResponse(
            Integer id,
            String transactionId,
            Double amount,
            String purpose,
            String status,
            String gatewayUrl
    ) {}

    @PostMapping("/donations")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    @Transactional
    public ResponseEntity<DonationResponse> initDonation(@Valid @RequestBody CreateDonationRequest req) {
        String tranId = "DON_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
        Donation d = new Donation();
        d.setDonorName(req.donorName().trim());
        d.setPhone(req.phone().trim());
        d.setAmount(req.amount());
        d.setPurpose(req.purpose().trim());
        d.setTransactionId(tranId);
        d.setStatus("PENDING");
        d.setDate(new Date());
        Donation saved = donationRepo.save(d);

        PaymentAuditLog log = new PaymentAuditLog();
        log.setTransactionId(tranId);
        log.setEntityType("DONATION");
        log.setEntityId(saved.getId());
        log.setPreviousState(null);
        log.setNewState("PENDING");
        log.setAmount(saved.getAmount());
        auditRepo.save(log);

        String gatewayUrl = null;
        try {
            gatewayUrl = sslCommerzService.initiatePayment(saved);
        } catch (RuntimeException ignored) {
            gatewayUrl = null;
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new DonationResponse(saved.getId(), tranId, saved.getAmount(), saved.getPurpose(), saved.getStatus(), gatewayUrl));
    }

    @GetMapping("/admin/donations")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Donation> listDonations() {
        return donationRepo.findAll();
    }
}
