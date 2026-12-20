package com.example.qrorder.payout.gateway;

import com.example.qrorder.billing.provider.ProviderCredentials;
import com.example.qrorder.payout.dto.StartRouteOnboardingRequest;
import com.example.qrorder.payout.model.RouteOnboardingRequirement;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.ConnectException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Component
public class RazorpayRouteOnboardingGateway implements RouteOnboardingGateway{

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final ObjectMapper json;
    private final String baseUrl;

    public RazorpayRouteOnboardingGateway(
            ObjectMapper json,
            @Value("${app.payments.razorpay.base-url:https://api.razorpay.com}")
            String baseUrl ){
        this.json = json;
        this.baseUrl = baseUrl.endsWith("/")
                ? baseUrl.substring(0, baseUrl.length() - 1)
                : baseUrl;
    }

    @Override
    public LinkedAccountResult createLinkedAccount(
            ProviderCredentials credentials,
            String referenceId,
            StartRouteOnboardingRequest request) {

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("category", request.category());
        profile.put("subcategory", request.subcategory());

        Map<String, Object> addresses = new LinkedHashMap<>();
        addresses.put("registered", linkedAccountAddress(request.registeredAddress()));
        if(request.operationalAddress() != null){
            addresses.put("operational", linkedAccountAddress(request.operationalAddress()));
        }
        profile.put("addresses", addresses);

        Map<String, Object> body =new LinkedHashMap<>();
        body.put("email", request.email());
        body.put("phone", request.phone());
        body.put("type", "route");
        body.put("reference_id", referenceId);
        body.put("legal_business_name", request.legalBusinessName());
        body.put("business_type", request.businessType());
        body.put("contact_name", request.owner().name());
        body.put("profile", profile);

        Map<String, Object> legalInfo = new LinkedHashMap<>();
        if(hasText(request.businessPan())){
          legalInfo.put("pan", request.businessPan().strip().toUpperCase());
        }
        if(hasText(request.gstin())){
            legalInfo.put("gst", request.gstin().strip().toUpperCase());
        }
        if(!legalInfo.isEmpty()){
            body.put("legal_info", legalInfo);
        }

        JsonNode response = send(credentials, "POST", "/v2/accounts", body);

        return new LinkedAccountResult(
                requiredText(response, "id"),
                response.path("status").asText("")
        );
    }

    @Override
    public StakeholderResult createStakeholder(
            ProviderCredentials credentials,
            String linkedAccountId,
            StartRouteOnboardingRequest.Owner owner){

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", owner.name());
        body.put("email", owner.email());
        body.put("percentage_ownership", owner.ownershipPercent());
        body.put("relationship", Map.of(
                "director", owner.director(),
                "executive", owner.executive()
        ));
        body.put("phone", Map.of("primary", phoneAsNumber(owner.phone())));
        body.put("address", Map.of(
                "residential", stakeholderAddress(owner.residentialAddress())
        ));
        body.put("kyc", Map.of("pan", owner.pan().strip().toUpperCase()));

        JsonNode response = send(
                credentials,
                "POST",
                "/v2/accounts/" + pathSegment(linkedAccountId) + "/stakeholders",
                body
        );

        return new StakeholderResult(requiredText(response, "id"));
    }

    @Override
    public ProductResult requestRouteProduct(
            ProviderCredentials credentials,
            String linkedAccountId){
        JsonNode response = send(
                credentials,
                "POST",
                "/v2/accounts/" + pathSegment(linkedAccountId) + "/products",
                Map.of(
                        "product_name", "route",
                        "tnc_accepted", true));
        return productResult(response);
    }

    @Override
    public ProductResult updateRouteSettlement(
            ProviderCredentials credentials,
            String linkedAccountId,
            String productId,
            StartRouteOnboardingRequest.SettlementAccount settlementAccount){

        Map<String, Object> settlement = new LinkedHashMap<>();
        settlement.put("account_number", settlementAccount.accountNumber());
        settlement.put("ifsc_code", settlementAccount.ifscCode().strip().toUpperCase());
        settlement.put("beneficiary_name", settlementAccount.beneficiaryName());

        JsonNode response = send(
                credentials,
                "PATCH",
                "/v2/accounts/" + pathSegment(linkedAccountId) + "/products/" + pathSegment(productId),
                Map.of("settlements", settlement, "tnc_accepted", true)
        );

        return productResult(response);
    }

    @Override
    public void updateLinkedAccount(
            ProviderCredentials credentials,
            String linkedAccountId,
            StartRouteOnboardingRequest request) {

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("category", request.category());
        profile.put("subcategory", request.subcategory());

        Map<String, Object> addresses = new LinkedHashMap<>();
        addresses.put("registered", linkedAccountAddress(request.registeredAddress()));
        if(request.operationalAddress() != null){
            addresses.put("operational", linkedAccountAddress(request.operationalAddress()));
        }
        profile.put("addresses", addresses);

        Map<String, Object> body =new LinkedHashMap<>();
        body.put("phone", request.phone());
        body.put("legal_business_name", request.legalBusinessName());
        body.put("contact_name", request.owner().name());
        body.put("profile", profile);

        Map<String, Object> legalInfo = new LinkedHashMap<>();

        if (hasText(request.businessPan())) {
            legalInfo.put("pan", request.businessPan().strip().toUpperCase());
        }
        if (hasText(request.gstin())) {
            legalInfo.put("gst", request.gstin().strip().toUpperCase());
        }
        if (!legalInfo.isEmpty()) {
            body.put("legal_info", legalInfo);
        }


        JsonNode response = send(
                credentials,
                "PATCH",
                "/v2/accounts/" + pathSegment(linkedAccountId),
                body
        );
    }

    @Override
    public void updateStakeholder(
            ProviderCredentials credentials,
            String linkedAccountId,
            String stakeholderId,
            StartRouteOnboardingRequest.Owner owner){


        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", owner.name());
        body.put("email", owner.email());
        body.put("percentage_ownership", owner.ownershipPercent());
        body.put("relationship", Map.of(
                "director", owner.director(),
                "executive", owner.executive()
        ));
        body.put("phone", Map.of("primary", phoneAsNumber(owner.phone())));
        body.put("address", Map.of(
                "residential", stakeholderAddress(owner.residentialAddress())
        ));
        body.put("kyc", Map.of("pan", owner.pan().strip().toUpperCase()));

        JsonNode response = send(
                credentials,
                "PATCH",
                "/v2/accounts/" + pathSegment(linkedAccountId) +"/stakeholders/" + pathSegment(stakeholderId),
                body
        );
    }


    private static ProductResult productResult(JsonNode response) {
        List<RouteOnboardingRequirement> requirements = new ArrayList<>();
        JsonNode items = response.path("requirements");

        if(items.isArray()){
            for(JsonNode item: items){
                requirements.add(new RouteOnboardingRequirement(
                        item.path("field_reference").asText(""),
                        item.path("resolution_url").asText(""),
                        item.path("reason_code").asText(""),
                        item.path("description").asText(""),
                        item.path("status").asText("")
                ));
            }
        }
        return new ProductResult(
                requiredText(response, "id"),
                response.path("activation_status").asText(""),
                List.copyOf(requirements)
        );
    }

    private static String pathSegment(String value) {
        if(!hasText(value)){
            throw new IllegalArgumentException("Razorpay ID is required");
        }
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static Map<String, Object> stakeholderAddress(StartRouteOnboardingRequest.@NotNull @Valid Address address) {

        String street = hasText(address.street2())
                ? address.street1().strip() + ", " + address.street2().strip()
                : address.street1().strip();

        return Map.of(
                "street", street,
                "city", address.city(),
                "state", address.state(),
                "postal_code", address.postalCode(),
                "country", address.country()
        );
    }

    private static long phoneAsNumber(String phone) {
        String digits = phone.replaceAll("[^0-9]","");
        try{
            return Long.parseLong(digits);
        }catch (NumberFormatException e){
            throw new IllegalArgumentException("Owner phone number is invalid", e);
        }
    }


    private static String requiredText(JsonNode response, String field) {
        String value = response.path(field).asText();
        if(value.isBlank()){
            throw new RouteGateway.Uncertain("Razorpay Route response is missing " + field, null);
        }
        return value;
    }

    private JsonNode send(ProviderCredentials credentials, String method, String path, Map<String, Object> body) {

        final String requestBody;
        try{
            requestBody = json.writeValueAsString(body);
        }catch(JsonProcessingException e){
            throw new IllegalStateException("Could not prepare the Razorpay Route request", e);
        }

        String basicAuth = Base64.getEncoder().encodeToString(
                (credentials.keyId() + ":" + credentials.keySecret())
                        .getBytes(StandardCharsets.UTF_8)
        );

        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + path))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Basic " + basicAuth)
                .header("Content-Type", "application/json")
                .method(
                        method,
                        HttpRequest.BodyPublishers.ofString(requestBody, StandardCharsets.UTF_8)
                )
                .build();

        final HttpResponse<String> response;
        try{
            response = http.send(request, HttpResponse.BodyHandlers.ofString());
        }catch(ConnectException | HttpConnectTimeoutException e){
            throw new RouteGateway.Unreachable("Could not connect to Razorpay Route", e);
        }catch(IOException e){
            throw new RouteGateway.Uncertain("Razorpay Route request did not complete", e);
        }catch(InterruptedException e){
            Thread.currentThread().interrupt();
            throw new RouteGateway.Uncertain("Interrupted while calling Razorpay Route", e);
        }

        int status = response.statusCode();
        if(status / 100 == 4){
            throw new RouteGateway.Rejected("Razorpay Route refused the request (HTTP " + status + "): " + describe(response.body()));
        }
        if(status / 100 != 2){
            throw new RouteGateway.Uncertain("Razorpay Route answered HTTP " + status, null);
        }

        try{
            return json.readTree(response.body());
        }catch(IOException e){
            throw new RouteGateway.Uncertain("Unreadable responses from Razorpay Route", e);
        }
    }

    private String describe(String responseBody) {
        try{
            String description = json.readTree(responseBody)
                    .path("error")
                    .path("description")
                    .asText("");
            return description.length() > 200
                    ? description.substring(0, 200)
                    : description;
        }catch (IOException e){
            return "";
        }
    }

    private static Map<String,Object> linkedAccountAddress(StartRouteOnboardingRequest.@NotNull @Valid Address address) {

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("street1", address.street1());
        if(hasText(address.street2())){
            result.put("street2", address.street2().strip());
        }
        result.put("city", address.city());
        result.put("state", address.state());
        result.put("postal_code", address.postalCode());
        result.put("country", address.country());
        return result;
    }

    private static boolean hasText(String value){
        return value != null && !value.isBlank();
    }

}
    
    