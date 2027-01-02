package com.example.qrorder.billing.service;


import com.example.qrorder.ordering.model.Order;
import com.example.qrorder.billing.model.Bill;
import com.example.qrorder.ordering.model.OrderStatus;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

final class BillScope {

    private BillScope() {}

    static List<Order> select(List<Order> all, String guestKey, boolean perGuest){
        if(!perGuest){
            return all;
        }
        List<Order> chosen = new ArrayList<>();
        for(Order order : all){
            if(keyOf(order).equals(guestKey)){
                chosen.add(order);
            }
        }
        return chosen;
    }

    static List<String> guestKeys(List<Order> all, boolean perGuest){
        if(!perGuest) {
            return List.of(Bill.TABLE);
        }
        LinkedHashSet<String> keys = new LinkedHashSet<>();
        for(Order order: all){
            if(order.getStatus() != OrderStatus.CANCELLED){
                keys.add(keyOf(order));
            }
        }
        return new ArrayList<>(keys);
    }

    static String labelFor(List<Order> mine){
        for(Order order: mine){
            if(order.getCustomerLabel() != null && !order.getCustomerLabel().isBlank()){
                return order.getCustomerLabel();
            }
        }
        return null;
    }

    private static String keyOf(Order order){
        String guest = order.getCustomerSessionId();
        return guest == null || guest.isBlank() ? Bill.TABLE : guest;
    }

}
    
    