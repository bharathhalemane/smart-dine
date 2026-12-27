package com.example.qrorder.billing.service;

import com.example.qrorder.billing.model.Bill;
import com.example.qrorder.billing.model.BillLineType;
import com.example.qrorder.tenancy.service.HotelLookupService;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;

@Service
public class BillNumberService {

    private static final DateTimeFormatter PERIOD = DateTimeFormatter.ofPattern("yyMM");

    private final MongoTemplate mongo;
    private final BillCounters counters;
    private final HotelLookupService hotels;
    private final Clock clock;

    public BillNumberService(MongoTemplate mongo, BillCounters counters, HotelLookupService hotels, Clock clock){
        this.mongo = mongo;
        this.counters = counters;
        this.hotels = hotels;
        this.clock = clock;
    }

    public Bill ensureNumber(Bill bill){
        if(bill.getBillNumber() != null || !hasFood(bill)){
            return bill;
        }
        ZoneId zone = hotels.findTimeZone(bill.getHotelId()).map(ZoneId::of).orElse(ZoneOffset.UTC);
        String period = PERIOD.format(clock.instant().atZone(zone));
        String number = format(period, counters.next(bill.getHotelId(), period));

        Bill numbered = mongo.findAndModify(
                Query.query(Criteria.where("id").is(bill.getId()).and("billNumber").is(null)),
                new Update().set("billNumber", number),
                FindAndModifyOptions.options().returnNew(true), Bill.class);
        if(numbered != null){
            return numbered;
        }
        Bill current = mongo.findById(bill.getId(), Bill.class);
        return current != null ? current : bill;
    }

    static String format(String period, long sequence){
        return period + "-" + String.format("%04d", sequence);
    }

    private boolean hasFood(Bill bill) {
        return bill.getLines().stream().anyMatch(line -> line.type() == BillLineType.ITEM);
    }
}
    
    