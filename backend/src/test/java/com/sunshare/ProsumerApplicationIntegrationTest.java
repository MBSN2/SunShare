package com.sunshare;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProsumerApplicationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String registerAndGetToken(String name, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "email", email,
                                "password", "Secret123!"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    private String loginCoordinatorAndGetToken() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "coordinator@sunshare.org",
                                "password", "Admin@123456"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void completeProsumerVerificationWorkflowAndSecurityRules() throws Exception {
        String memberToken = registerAndGetToken("Priya Sharma", "priya.verify@sunshare.local");
        String coordToken = loginCoordinatorAndGetToken();

        // 1. Initially member application status is NOT_SUBMITTED
        mockMvc.perform(get("/api/prosumer-applications/my")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NOT_SUBMITTED"))
                .andExpect(jsonPath("$.application").isEmpty());

        // 2. Member cannot access coordinator verification APIs
        mockMvc.perform(get("/api/prosumer-applications")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/prosumer-applications/summary")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());

        // 3. Invalid empty submission is rejected with 400 Bad Request
        mockMvc.perform(post("/api/prosumer-applications")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "solarCapacity", 0,
                                "installationAddress", "",
                                "serviceNumber", ""
                        ))))
                .andExpect(status().isBadRequest());

        // 4. Member submits valid prosumer application -> PENDING, role stays MEMBER
        MvcResult submitRes = mockMvc.perform(post("/api/prosumer-applications")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "solarCapacity", 5.5,
                                "installationAddress", "42 Solar Street, Green Park",
                                "serviceNumber", "EL-99001"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.memberRole").value("MEMBER"))
                .andExpect(jsonPath("$.completedChecks").value(0))
                .andReturn();
        long firstAppId = objectMapper.readTree(submitRes.getResponse().getContentAsString()).get("id").asLong();

        // 5. Duplicate PENDING submission from same member is rejected with 409 Conflict
        mockMvc.perform(post("/api/prosumer-applications")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "solarCapacity", 6.0,
                                "installationAddress", "Duplicate Address",
                                "serviceNumber", "EL-99002"
                        ))))
                .andExpect(status().isConflict());

        // 6. Member cannot approve or modify checklist on their own application
        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/checklist")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "detailsVerified", true,
                                "installationDetailsVerified", true,
                                "serviceNumberVerified", true
                        ))))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/approve")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());

        // 7. Coordinator cannot approve before all 3 checklist checks are complete (0/3 and 2/3 fail)
        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/approve")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("coordinatorRemarks", "Trying early approve"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/checklist")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "detailsVerified", true,
                                "installationDetailsVerified", true,
                                "serviceNumberVerified", false,
                                "coordinatorRemarks", "Checking service number"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedChecks").value(2));

        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/approve")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isBadRequest());

        // 8. Coordinator reject requires non-empty reason
        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/reject")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("rejectionReason", "   "))))
                .andExpect(status().isBadRequest());

        // 9. Coordinator rejects application with clear reason -> status REJECTED, visible to member
        mockMvc.perform(patch("/api/prosumer-applications/" + firstAppId + "/reject")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "rejectionReason", "Service number EL-99001 could not be matched to address.",
                                "coordinatorRemarks", "Please correct the utility consumer number."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.memberRole").value("MEMBER"));

        mockMvc.perform(get("/api/prosumer-applications/my")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.application.rejectionReason")
                        .value("Service number EL-99001 could not be matched to address."));

        // 10. Member reapplies with corrected service number -> PENDING
        MvcResult resubmitRes = mockMvc.perform(post("/api/prosumer-applications")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "solarCapacity", 5.5,
                                "installationAddress", "42 Solar Street, Green Park",
                                "serviceNumber", "EL-99001-CORRECTED"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        long secondAppId = objectMapper.readTree(resubmitRes.getResponse().getContentAsString()).get("id").asLong();

        // Coordinator summary and list filter reflect real DB records
        mockMvc.perform(get("/api/prosumer-applications/summary")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalApplications").value(2))
                .andExpect(jsonPath("$.pendingApplications").value(1))
                .andExpect(jsonPath("$.rejectedApplications").value(1))
                .andExpect(jsonPath("$.approvedApplications").value(0));

        mockMvc.perform(get("/api/prosumer-applications?status=PENDING")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].serviceNumber", hasItem("EL-99001-CORRECTED")));

        mockMvc.perform(get("/api/prosumer-applications/" + secondAppId)
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.memberName").value("Priya Sharma"))
                .andExpect(jsonPath("$.serviceNumber").value("EL-99001-CORRECTED"));

        // 11. Coordinator completes all 3 checks -> approves -> member role becomes PROSUMER
        mockMvc.perform(patch("/api/prosumer-applications/" + secondAppId + "/checklist")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "detailsVerified", true,
                                "installationDetailsVerified", true,
                                "serviceNumberVerified", true,
                                "coordinatorRemarks", "All three details verified against registry."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedChecks").value(3));

        mockMvc.perform(patch("/api/prosumer-applications/" + secondAppId + "/approve")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "coordinatorRemarks", "Approved for rooftop solar participation."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.memberRole").value("PROSUMER"));

        // Member's /api/auth/me now reflects PROSUMER role immediately
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PROSUMER"));

        // Member's /my endpoint returns APPROVED
        mockMvc.perform(get("/api/prosumer-applications/my")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // Summary reflects approval
        mockMvc.perform(get("/api/prosumer-applications/summary")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingApplications").value(0))
                .andExpect(jsonPath("$.approvedApplications").value(1));

        // 12. Newly promoted PROSUMER cannot submit another application
        mockMvc.perform(post("/api/prosumer-applications")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "solarCapacity", 5.5,
                                "installationAddress", "42 Solar Street",
                                "serviceNumber", "EL-99001-CORRECTED"
                        ))))
                .andExpect(status().isForbidden());
    }
}
