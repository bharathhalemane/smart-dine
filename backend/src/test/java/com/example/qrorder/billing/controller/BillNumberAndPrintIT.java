package com.example.qrorder.billing.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.qrorder.billing.model.Bill;
import com.example.qrorder.billing.repository.BillRepository;
import com.example.qrorder.dining.model.DiningSession;
import com.example.qrorder.dining.repository.DiningSessionRepository;
import com.example.qrorder.identity.model.User;
import com.example.qrorder.identity.repository.UserRepository;
import com.example.qrorder.menu.model.Diet;
import com.example.qrorder.ordering.model.Order;
import com.example.qrorder.ordering.model.OrderLine;
import com.example.qrorder.ordering.model.OrderStatus;
import com.example.qrorder.ordering.repository.OrderRepository;
import com.example.qrorder.support.AbstractIntegrationTest;
import com.example.qrorder.tenancy.model.Hotel;
import com.example.qrorder.tenancy.model.HotelMembership;
import com.example.qrorder.tenancy.model.HotelRole;
import com.example.qrorder.tenancy.repository.HotelMembershipRepository;
import com.example.qrorder.tenancy.repository.HotelRepository;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/** M17 (running bill number) and M18 (printable bill). */
class BillNumberAndPrintIT extends AbstractIntegrationTest {

    private static final String PASSWORD = "correct-horse-battery";
    private static final String NUMBER = "\\d{4}-\\d{4}";

    @Autowired MockMvc mvc;
    @Autowired MongoTemplate mongo;
    @Autowired UserRepository users;
    @Autowired HotelRepository hotels;
    @Autowired HotelMembershipRepository memberships;
    @Autowired DiningSessionRepository sessions;
    @Autowired OrderRepository orders;
    @Autowired BillRepository bills;
    @Autowired PasswordEncoder encoder;

    String hotelId;
    String otherHotelId;

    @BeforeEach
    void seed() {
        users.deleteAll();
        memberships.deleteAll();
        hotels.deleteAll();
        sessions.deleteAll();
        orders.deleteAll();
        bills.deleteAll();
        mongo.remove(new Query(), "billCounters");
        hotelId = hotels.save(new Hotel("spice-garden", "Spice Garden", "x", null, "Asia/Kolkata", "INR",
                Instant.now())).getId();
        otherHotelId = hotels.save(new Hotel("other-place", "Other Place", "y", null, "Asia/Kolkata", "INR",
                Instant.now())).getId();
        member(hotelId, "cashier@example.com", "Cashier Chitra", HotelRole.CASHIER);
        member(hotelId, "cook@example.com", "Cook Ravi", HotelRole.KITCHEN);
        member(otherHotelId, "othercashier@example.com", "Other Cashier", HotelRole.CASHIER);
        member(otherHotelId, "otherwaiter@example.com", "Other Waiter", HotelRole.WAITER);
    }

    // ---------- bill number ----------

    @Test
    void aBillHasNoNumberUntilFoodIsDelivered() throws Exception {
        String session = session(hotelId, "t-1", "T1");
        String orderId = order(hotelId, session, OrderStatus.PENDING, line("Paneer Tikka", 28000L, 2));

        assertThat(numberOf(bill(hotelId, "cashier@example.com", session))).isNull();

        setStatus(orderId, OrderStatus.DELIVERED);
        String number = numberOf(bill(hotelId, "cashier@example.com", session));
        assertThat(number).matches(NUMBER).endsWith("-0001");

        // reading again never changes it
        assertThat(numberOf(bill(hotelId, "cashier@example.com", session))).isEqualTo(number);
    }

    @Test
    void numbersCountUpPerRestaurantAndEachRestaurantStartsAtOne() throws Exception {
        String a1 = session(hotelId, "t-1", "T1");
        String a2 = session(hotelId, "t-2", "T2");
        String b1 = session(otherHotelId, "o-1", "T1");
        order(hotelId, a1, OrderStatus.DELIVERED, line("Naan", 4000L, 3));
        order(hotelId, a2, OrderStatus.DELIVERED, line("Naan", 4000L, 1));
        order(otherHotelId, b1, OrderStatus.DELIVERED, line("Naan", 4000L, 2));

        assertThat(numberOf(bill(hotelId, "cashier@example.com", a1))).endsWith("-0001");
        assertThat(numberOf(bill(hotelId, "cashier@example.com", a2))).endsWith("-0002");
        assertThat(numberOf(bill(otherHotelId, "othercashier@example.com", b1))).endsWith("-0001");
    }

    @Test
    void theNumberIsSavedOnTheBillAndNeverRegenerated() throws Exception {
        String session = session(hotelId, "t-1", "T1");
        order(hotelId, session, OrderStatus.DELIVERED, line("Naan", 4000L, 3));
        String shown = numberOf(bill(hotelId, "cashier@example.com", session));
        assertThat(shown).matches(NUMBER);
        assertThat(mongo.findAll(Bill.class)).singleElement().extracting("billNumber").isEqualTo(shown);
    }

    // ---------- printable bill ----------

    @Test
    void thePrintableBillHasTheRestaurantItemsAndTotals() throws Exception {
        String session = session(hotelId, "t-1", "T1");
        order(hotelId, session, OrderStatus.DELIVERED, line("Paneer Tikka", 28000L, 2), line("Naan", 4000L, 3));

        print(hotelId, "cashier@example.com", session)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurant.name").value("Spice Garden"))
                .andExpect(jsonPath("$.tableNumber").value("T1"))
                .andExpect(jsonPath("$.billNumber").value(org.hamcrest.Matchers.matchesPattern(NUMBER)))
                .andExpect(jsonPath("$.lines.length()").value(2))
                .andExpect(jsonPath("$.lines[0].name").value("Paneer Tikka"))
                .andExpect(jsonPath("$.lines[0].quantity").value(2))
                .andExpect(jsonPath("$.lines[0].lineTotalMinor").value(56000))
                .andExpect(jsonPath("$.subtotalMinor").value(68000))
                .andExpect(jsonPath("$.payments.length()").value(0))
                .andExpect(jsonPath("$.paid").value(false))
                .andExpect(jsonPath("$.complete").value(true));
    }

    @Test
    void thePrintableBillAgreesWithTheStaffBill() throws Exception {
        String session = session(hotelId, "t-1", "T1");
        order(hotelId, session, OrderStatus.DELIVERED, line("Paneer Tikka", 28000L, 2));

        String billBody = bill(hotelId, "cashier@example.com", session).andReturn().getResponse().getContentAsString();
        String printBody = print(hotelId, "cashier@example.com", session).andReturn().getResponse().getContentAsString();
        for (String field : List.of("billNumber", "subtotalMinor", "taxMinor", "platformFeeMinor", "totalMinor",
                "paidMinor", "balanceMinor")) {
            assertThat((Object) JsonPath.read(printBody, "$." + field))
                    .as(field).isEqualTo(JsonPath.read(billBody, "$." + field));
        }
    }

    @Test
    void onlyStaffWhoCanTakePaymentOrDeliverCanPrint() throws Exception {
        String session = session(hotelId, "t-1", "T1");
        order(hotelId, session, OrderStatus.DELIVERED, line("Naan", 4000L, 1));

        print(hotelId, "cook@example.com", session).andExpect(status().isForbidden());
        print(hotelId, null, session).andExpect(status().isUnauthorized());
        print(hotelId, "otherwaiter@example.com", session).andExpect(status().isNotFound()); // not a member here
        print(hotelId, "cashier@example.com", "no-such-session").andExpect(status().isNotFound());
    }

    @Test
    void aRestaurantCannotPrintAnotherRestaurantsTable() throws Exception {
        String foreign = session(otherHotelId, "t-1", "T1");
        order(otherHotelId, foreign, OrderStatus.DELIVERED, line("Naan", 4000L, 1));
        print(hotelId, "cashier@example.com", foreign).andExpect(status().isNotFound());
    }

    // ---------- helpers ----------

    private void member(String hotel, String email, String name, HotelRole role) {
        User user = new User(email, encoder.encode(PASSWORD), name);
        user.setEmailVerified(true);
        user = users.save(user);
        memberships.save(new HotelMembership(hotel, user.getId(), Set.of(role), user.getId(), Instant.now()));
    }

    private String session(String hotel, String tableId, String number) {
        return sessions.save(new DiningSession(hotel, tableId, number, Instant.now())).getId();
    }

    private OrderLine line(String name, long unit, int quantity) {
        return new OrderLine("item-" + name, name, Diet.VEG, null, null, List.of(), unit, quantity,
                unit * quantity, null);
    }

    private String order(String hotel, String sessionId, OrderStatus status, OrderLine... lines) {
        long subtotal = 0;
        for (OrderLine l : lines) {
            subtotal += l.lineTotalMinor();
        }
        Order saved = orders.save(new Order(hotel, sessionId, "t-1", "T1", "cust-1", "Guest 1", "INR",
                List.of(lines), subtotal, null, null, Instant.now()));
        setStatus(saved.getId(), status);
        return saved.getId();
    }

    private void setStatus(String orderId, OrderStatus status) {
        mongo.updateFirst(Query.query(Criteria.where("_id").is(orderId)),
                new Update().set("status", status), Order.class);
    }

    private String login(String email) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk()).andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.accessToken");
    }

    private ResultActions bill(String hotel, String email, String sessionId) throws Exception {
        return call(hotel, email, sessionId, "/bill");
    }

    private ResultActions print(String hotel, String email, String sessionId) throws Exception {
        return call(hotel, email, sessionId, "/bill/print");
    }

    private ResultActions call(String hotel, String email, String sessionId, String path) throws Exception {
        var request = get("/api/v1/hotels/" + hotel + "/sessions/" + sessionId + path);
        if (email != null) {
            request.header(HttpHeaders.AUTHORIZATION, "Bearer " + login(email));
        }
        return mvc.perform(request);
    }

    private static String numberOf(ResultActions bill) throws Exception {
        return JsonPath.read(bill.andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),
                "$.billNumber");
    }
}