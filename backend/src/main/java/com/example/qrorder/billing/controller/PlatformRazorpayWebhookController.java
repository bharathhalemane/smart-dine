package com.example.qrorder.billing.controller;

import com.example.qrorder.billing.service.OnlinePaymentWebhookService;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public, like the per-hotel one: trust comes only from the signature over the raw body. */
@RestController
@RequestMapping("/api/v1/webhooks/razorpay-platform")
public class PlatformRazorpayWebhookController {

    private static final Logger log = LoggerFactory.getLogger(PlatformRazorpayWebhookController.class);

    private final OnlinePaymentWebhookService service;

    public PlatformRazorpayWebhookController(OnlinePaymentWebhookService service) {
        this.service = service;
    }

    @PostMapping
    public Map<String, String> receive(
            @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature,
            @RequestBody byte[] body) {
        log.info("Razorpay platform webhook received: signaturePresent={}, bytes={}", signature != null, body.length);
        try {
            service.handlePlatform(body, signature);
        } catch (RuntimeException e) {
            log.warn("Razorpay platform webhook rejected: {}", e.getMessage());
            throw e;
        }
        return Map.of("status", "ok");
    }
}