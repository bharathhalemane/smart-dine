package com.example.qrorder.ordering.service;

/** Supplies the fee snapshot to attach when an order is placed. */
public interface OrderPlatformFeePolicy {

    long platformFeeMinor(String hotelId);
}
