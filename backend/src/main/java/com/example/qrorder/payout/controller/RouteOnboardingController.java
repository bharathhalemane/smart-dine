package com.example.qrorder.payout.controller;

import com.example.qrorder.payout.dto.RouteOnboardingView;
import com.example.qrorder.payout.dto.StartRouteOnboardingRequest;
import com.example.qrorder.payout.service.RouteOnboardingService;
import com.example.qrorder.tenancy.context.CurrentTenant;
import com.example.qrorder.tenancy.context.TenantContext;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/hotels/{hotelId}/payout-onboarding")
public class RouteOnboardingController {

    private final RouteOnboardingService service;

    public RouteOnboardingController(RouteOnboardingService service){
        this.service = service;
    }

    @GetMapping
    public RouteOnboardingView status(@CurrentTenant TenantContext tenant){
        return service.get(tenant);
    }

    @PostMapping
    public RouteOnboardingView start(
            @CurrentTenant TenantContext tenant,
            @Valid @RequestBody StartRouteOnboardingRequest request){
        return service.start(tenant, request);
    }

    @PostMapping("/clarification")
    public RouteOnboardingView resubmitClarification(
            @CurrentTenant TenantContext tenant,
            @Valid @RequestBody StartRouteOnboardingRequest request){
        return service.resubmitClarification(tenant, request);
    }


}
    
    