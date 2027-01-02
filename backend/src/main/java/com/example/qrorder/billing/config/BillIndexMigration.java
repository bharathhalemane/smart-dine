package com.example.qrorder.billing.config;

import com.example.qrorder.billing.model.Bill;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexInfo;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

@Component
public class BillIndexMigration implements SmartInitializingSingleton {

    private static final Logger log = LoggerFactory.getLogger((BillIndexMigration.class));

    private final MongoTemplate mongo;

    public BillIndexMigration(MongoTemplate mongo){
        this.mongo = mongo;
    }

    @Override
    public void afterSingletonsInstantiated() {
        IndexOperations indexes = mongo.indexOps(Bill.class);
        try{
            for(IndexInfo info : indexes.getIndexInfo()){
                boolean onlySession = info.getIndexFields().size() == 1
                        && "diningSessionId".equals(info.getIndexFields().get(0).getKey());
                if(info.isUnique() && onlySession){
                    indexes.dropIndex(info.getName());
                    log.info("Dropped the old one-bill-per-session index '{}'", info.getName());
                }
            }
        }catch(RuntimeException e){
            log.debug("Bills collection has no indexes yet: {}", e.getMessage());
        }
        long marked = mongo.updateMulti(Query.query(Criteria.where("guestKey").exists(false)),
                new Update().set("guestKey", Bill.TABLE), Bill.class).getModifiedCount();

        if(marked > 0) {
            log.info("Marked {} existing bills as the table bill", marked);
        }
    }
}
    
    