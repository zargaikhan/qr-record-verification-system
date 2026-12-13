
package org.example.qr.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CreateRecordRequest(

    @NotBlank @Size(max = 100)
    String name,

    @NotBlank @Size(max = 100)
    String surname,

    @NotNull
    LocalDate dateOfIssue,

    @NotBlank @Size(max = 80)
    String documentNumber,

    @NotBlank @Size(max = 80)
    String passportCountry,

    @NotBlank @Size(max = 100)
    String visaCategory,

    @NotBlank @Size(max = 100)
    String visaSubCategory,

    @NotBlank @Size(max = 100)
    String applicationType,

    @NotBlank @Size(max = 100)
    String stayingFacility,

    @NotNull
    LocalDate visaStartDate,

    @NotNull
    LocalDate visaEndDate,

    @NotNull @Min(1)
    Integer visaDuration
) {}
