package com.petscare.controller;

import com.petscare.entity.PushSubscription;
import com.petscare.repository.PushSubscriptionRepository;
import com.petscare.service.EmergencyV1Service;
import com.petscare.service.RealtimeEventService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class RealtimeV1Controller {

    private final RealtimeEventService realtimeService;
    private final EmergencyV1Service emergencyService;
    private final PushSubscriptionRepository pushRepo;

    public RealtimeV1Controller(
            RealtimeEventService realtimeService,
            EmergencyV1Service emergencyService,
            PushSubscriptionRepository pushRepo) {
        this.realtimeService = realtimeService;
        this.emergencyService = emergencyService;
        this.pushRepo = pushRepo;
    }

    public record PushSubscribeRequest(
            @NotBlank @Size(max = 512) String endpoint,
            @NotBlank @Size(max = 255) String p256dh,
            @NotBlank @Size(max = 255) String auth
    ) {}

    @GetMapping(value = "/emergency/{id}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @PreAuthorize("isAuthenticated()")
    public SseEmitter streamEmergencyEvents(@PathVariable Integer id, Authentication auth) {
        Integer userId = (Integer) auth.getDetails();
        String role = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(a -> a.replace("ROLE_", ""))
                .findFirst()
                .orElse("CUSTOMER");

        // Enforce IDOR/Ownership check before opening stream
        emergencyService.trackWithOwnershipCheck(id, userId, role);
        return realtimeService.subscribeEmergency(id);
    }

    @PostMapping("/push/subscribe")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> subscribePush(
            @Valid @RequestBody PushSubscribeRequest req,
            Authentication auth) {
        String role = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(a -> a.replace("ROLE_", ""))
                .findFirst()
                .orElse("CUSTOMER");

        PushSubscription sub = pushRepo.findByEndpoint(req.endpoint()).orElseGet(PushSubscription::new);
        sub.setUsername(auth.getName());
        sub.setRole(role);
        sub.setEndpoint(req.endpoint());
        sub.setP256dh(req.p256dh());
        sub.setAuth(req.auth());
        pushRepo.save(sub);

        return ResponseEntity.ok(Map.of("success", true));
    }

    @DeleteMapping("/push/unsubscribe")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> unsubscribePush(
            @RequestParam String endpoint,
            Authentication auth) {
        pushRepo.findByEndpoint(endpoint).ifPresent(sub -> {
            if (sub.getUsername().equals(auth.getName())) {
                pushRepo.delete(sub);
            }
        });
        return ResponseEntity.ok(Map.of("success", true));
    }
}
