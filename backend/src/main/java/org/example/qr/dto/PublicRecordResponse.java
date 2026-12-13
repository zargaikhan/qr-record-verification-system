package org.example.qr.dto;

import org.example.qr.model.IdentityRecord;
import org.example.qr.model.RecordStatus;
import java.time.LocalDate;

public record PublicRecordResponse(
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
    String photoUrl,
    RecordStatus status
) {
    public static PublicRecordResponse from(IdentityRecord r, String baseUrl) {
        String passport = r.getDocumentNumber();

        String maskedPassport = passport == null || passport.length() <= 2
            ? "**"
            : passport.substring(0, 1)
                + "*".repeat(passport.length() - 2)
                + passport.substring(passport.length() - 1);

        return new PublicRecordResponse(
            r.getName(),
            r.getSurname(),
            r.getDateOfIssue(),
            maskedPassport,
            r.getPassportCountry(),
            r.getVisaCategory(),
            r.getVisaSubCategory(),
            r.getApplicationType(),
            r.getStayingFacility(),
            r.getVisaStartDate(),
            r.getVisaEndDate(),
            r.getVisaDuration(),
            r.getPhotoData() == null ? null :
                baseUrl + "/api/public/photo/" + r.getVerificationToken(),
            r.getStatus()
        );
    }
}