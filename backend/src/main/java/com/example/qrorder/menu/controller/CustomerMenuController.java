package com.example.qrorder.menu.controller;

import com.example.qrorder.dining.service.CustomerCookies;
import com.example.qrorder.dining.service.CustomerSessionService;
import com.example.qrorder.menu.dto.PublicMenuResponse;
import com.example.qrorder.menu.service.PublicMenuService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/customer/menu")
public class CustomerMenuController {
    private final CustomerSessionService customers;
    private final PublicMenuService menus;

    public CustomerMenuController(CustomerSessionService customers, PublicMenuService menus){
        this.menus = menus;
        this.customers = customers;
    }

    @GetMapping
    public ResponseEntity<PublicMenuResponse> get(
            @CookieValue(name = CustomerCookies.NAME, required = false) String cookie
    ){
        var customer = customers.resolve(cookie);
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(menus.menuFor(customer.hotelId()));
    }

}
    
    