
package org.example.qr.dto;

import org.example.qr.model.IdentityRecord;
import org.example.qr.model.RecordStatus;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record RecordResponse(
    Long id,
    String name,
    String surname,
    LocalDate dateOfIssue,
    String documentNumber,
    String passportCountry,
    String visaCategory,
    String visaSubCategory,
    String applicationType,
    String stayingFacility,
    LocalDate visaStartDate,
    LocalDate visaEndDate,
    Integer visaDuration,
    String verificationUrl,
    String photoUrl,
    RecordStatus status,
    OffsetDateTime createdAt
) {
    public static RecordResponse from(IdentityRecord r, String baseUrl) {
        return new RecordResponse(
            r.getId(),
            r.getName(),
            r.getSurname(),
            r.getDateOfIssue(),
            r.getDocumentNumber(),
            r.getPassportCountry(),
            r.getVisaCategory(),
            r.getVisaSubCategory(),
            r.getApplicationType(),
            r.getStayingFacility(),
            r.getVisaStartDate(),
            r.getVisaEndDate(),
            r.getVisaDuration(),
            baseUrl + "/verify/" + r.getVerificationToken(),
            r.getPhotoData() == null ? null : baseUrl + "/api/public/photo/" + r.getVerificationToken(),
            r.getStatus(),
            r.getCreatedAt()
        );
    }
}
