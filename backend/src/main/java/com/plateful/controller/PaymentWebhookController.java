package com.plateful.controller;

import com.plateful.service.OrderService;
import com.plateful.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentWebhookController {

    private final PaymentService paymentService;
    private final OrderService orderService;

    /**
     * Razorpay server-to-server webhook for payment.captured reconciliation.
     * Ensures paid orders are confirmed even if the customer closes their browser mid-checkout.
     */
    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> handleWebhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {

        paymentService.verifyWebhookSignature(rawBody, signature);

        JSONObject event = new JSONObject(rawBody);
        String eventType = event.optString("event", "");

        if ("payment.captured".equals(eventType)) {
            JSONObject payload = event.optJSONObject("payload");
            JSONObject paymentWrapper = payload != null ? payload.optJSONObject("payment") : null;
            JSONObject entity = paymentWrapper != null ? paymentWrapper.optJSONObject("entity") : null;
            if (entity != null) {
                String razorpayOrderId = entity.optString("order_id", "");
                String paymentId = entity.optString("id", "");
                if (!razorpayOrderId.isBlank() && !paymentId.isBlank()) {
                    orderService.confirmPaymentFromWebhook(razorpayOrderId, paymentId);
                }
            }
        } else {
            log.debug("Ignoring Razorpay webhook event: {}", eventType);
        }

        return ResponseEntity.ok(Map.of("status", "ok"));
    }
}
