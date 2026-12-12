package com.example.qrorder.ordering.dto;

import com.example.qrorder.common.model.PaymentSource;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record PlaceOrderRequest(
        @NotNull PaymentSource paymentSource,
        @NotNull @Size(min = 1, max = 50) List<@Valid CartLine> lines
        ) {
}
