package com.example.qrorder.billing.service;

import com.example.qrorder.billing.model.BillCounter;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BillCounters {

    private final MongoTemplate mongo;

    public BillCounters(MongoTemplate mongo){
        this.mongo = mongo;
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public long next(String hotelId, String period){
        Query counter = Query.query(Criteria.where("id").is("bill:"+hotelId+":"+period));
        for(int attempt = 0; ; attempt++){
            try{
                BillCounter updated = mongo.findAndModify(counter, new Update().inc("seq", 1),
                        FindAndModifyOptions.options().upsert(true).returnNew(true), BillCounter.class);
                return updated.getSeq();
            }catch(DuplicateKeyException firstCreationCollided){
                if(attempt>=1){
                    throw firstCreationCollided;
                }
            }
        }

    }

}
    
    