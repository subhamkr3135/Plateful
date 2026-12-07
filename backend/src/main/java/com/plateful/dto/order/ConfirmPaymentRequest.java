package com.plateful.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ConfirmPaymentRequest {

    @NotBlank(message = "Payment ID is required")
    @Size(max = 255)
    private String paymentId;

    @NotBlank(message = "Razorpay order ID is required")
    @Size(max = 255)
    private String razorpayOrderId;

    @NotBlank(message = "Payment signature is required")
    @Size(max = 255)
    private String signature;
}
