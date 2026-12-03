sap.ui.define([
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/core/BusyIndicator"
], function (MessageBox, MessageToast) {
    "use strict";

    function _formatDateISO(oDate) {
        var oFormat = sap.ui.core.format.DateFormat.getDateInstance({
            pattern: "yyyy-MM-dd"
        });
        return oFormat.format(oDate);
    }

    function _formatTimeHHmmss(oDate) {
        var oFormat = sap.ui.core.format.DateFormat.getTimeInstance({
            pattern: "HH:mm:ss"
        });
        return oFormat.format(oDate);
    }

    function _toNumberOrNull(vVal) {
        if (vVal === "" || vVal === null || vVal === undefined) {
            return null;
        }
        var nVal = Number(vVal);
        return isNaN(nVal) ? null : nVal;
    }

    function _toISODateIfNeeded(vDateVal) {
        if (
            vDateVal === null ||
            vDateVal === undefined ||
            vDateVal === ""
        ) {
            return "";
        }

        if (vDateVal instanceof Date) {
            if (isNaN(vDateVal.getTime())) {
                return "";
            }

            return _formatDateISO(vDateVal);
        }

        var sValue =
            String(vDateVal).trim();

        /*
        * Already in the API-required format.
        */
        var aIsoMatch =
            sValue.match(
                /^(\d{4})-(\d{2})-(\d{2})$/
            );

        if (aIsoMatch) {
            return sValue;
        }

        /*
        * Convert displayed MM/dd/yyyy into yyyy-MM-dd
        * if a displayed value reaches the payload layer.
        */
        var aSlashMatch =
            sValue.match(
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
            );

        if (aSlashMatch) {
            var sMonth =
                aSlashMatch[1].padStart(
                    2,
                    "0"
                );

            var sDay =
                aSlashMatch[2].padStart(
                    2,
                    "0"
                );

            return (
                aSlashMatch[3] +
                "-" +
                sMonth +
                "-" +
                sDay
            );
        }

        return "";
    }

    function _mapInspectionTypeToCode(sType) {
        var mMap = {
            REGULAR: 1,
            INCIDENT: 2,
            TECHNICAL: 3,
            FOLLOW_UP: 4
        };
        return mMap[sType] || 1;
    }

    function _mapFacilitySubTypeToCode(sSubType) {
        var mMap = {
            PRE_CONSTRUCTION: 1,
            DURING_CONSTRUCTION: 2,
            POST_CONSTRUCTION: 3,
            DEFAULT: 5
        };
        return mMap[sSubType] || 5;
    }

    return {
        _buildInspectionPayload: function (oFormData) {
            var oNow = new Date();
            var bIsHsfp = oFormData.assignTo === "HSFP";

            // Dynamic source values gathered at runtime
            var oDynamicContext = Object.assign({}, oFormData, {
                INSID: oFormData.inspectionId || 0,
                /*
                * 1 = HSD
                * 0 = HSFP
                */
                ASNTY: bIsHsfp ? 0 : 1,
                SDUPI: bIsHsfp
                    ? (oFormData.additionalHsdInspectorId || "")
                    : (oFormData.assignedHsdInspectorId || ""),
                SFUPI: bIsHsfp
                    ? (oFormData.assignedHsfpInspectorId || null)
                    : null,

                createdTime: _formatTimeHHmmss(oNow),
                SUBDT: _formatDateISO(oNow),
                SUBTI: _formatTimeHHmmss(oNow),
                TIMZO: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
                ISAVE: true
            });

            // Field map: [targetApiField, sourceFormKey, type]
            var aFieldMap = [
                ["INSID", "INSID", "number"],
                ["INSTY", "inspectionType", "number"],
                ["FASTY", "facilitiesSubType", "number"],
                ["BULID", "buildingId", "number"],
                ["REGID", "regionId", "number"],
                ["BULCD", "buildingCode", "string"],
                ["BLCTY", "city", "string"],
                ["CCOID", "countryId", "number"],
                ["BLOCU", "buildingOccupancy", "number"],
                ["BLGRS", "area", "number"],
                ["BLFLR", "floor", "number"],
                ["CCRDT", "createdDate", "date"],
                ["CCRTM", "createdTime", "string"],
                ["CCRBY", "createdBy", "string"],
                ["MCODE", "missionCode", "string"],
                ["ASNTY", "ASNTY", "number"],
                ["SDUPI", "SDUPI", "string"],
                ["SFUPI", "SFUPI", "nullable"],
                ["DUEDT", "dueDate", "date"],
                ["INSDT", "inspectionDate", "date"],
                ["INCOM", "comments", "string"],
                ["INOBJ", "objectives", "string"],
                ["SUBDT", "SUBDT", "string"],
                ["SUBTI", "SUBTI", "string"],
                ["TIMZO", "TIMZO", "string"],
                ["ISAVE", "ISAVE", "boolean"]
            ];

            var oInspectionDetails = {};

            aFieldMap.forEach(function (aRule) {
                var sTargetKey = aRule[0];
                var sSourceKey = aRule[1];
                var sType = aRule[2];
                var vRaw = oDynamicContext[sSourceKey];

                if (sType === "number") {
                    oInspectionDetails[sTargetKey] = _toNumberOrNull(vRaw);
                } else if (sType === "date") {
                    oInspectionDetails[sTargetKey] = _toISODateIfNeeded(vRaw);
                } else if (sType === "boolean") {
                    oInspectionDetails[sTargetKey] = Boolean(vRaw);
                } else if (sType === "nullable") {
                    oInspectionDetails[sTargetKey] = (vRaw === "" || vRaw === undefined) ? null : vRaw;
                } else {
                    oInspectionDetails[sTargetKey] = (vRaw === undefined || vRaw === null) ? "" : String(vRaw);
                }
            });
            //For Change History, we need to return the updated sections as well. This is used in the backend to determine which sections have been updated.
            return JSON.stringify({
                InspectionDetails: oInspectionDetails,
                UpdatedSections:
                    "Create Inspection"
            });
        },

        _createInspection: function (oFormData) {
            var oODataModel = this.getOwnerComponent().getModel();
            var oInspectionModel = this.getView().getModel("inspection");
            var sInnerPayload = this._buildInspectionPayload(oFormData);
            console.log(
                "CREATE INSPECTION PAYLOAD",
                JSON.parse(sInnerPayload)
            );

            oInspectionModel.setProperty("/ui/busy", true);
            //BusyIndicator.show(0);

            var sServiceUrl = (oODataModel && oODataModel.sServiceUrl)
                ? oODataModel.sServiceUrl.replace(/\/$/, "")
                : "";

            if (!sServiceUrl) {
                oInspectionModel.setProperty("/ui/busy", false);
                //BusyIndicator.hide();
                sap.m.MessageBox.error("The role-specific OData service is not available.");
                return;
            }

            var sPostUrl = sServiceUrl + "/Ab7Kx9Qm2Lp4Rs8T";

            jQuery.ajax({
                url: sPostUrl,
                method: "POST",
                contentType: "application/json",
                data: JSON.stringify({
                    PAYLOAD: sInnerPayload
                }),
                success: function (oData) {
                    var sRawResult = (oData && oData.d && oData.d.Ab7Kx9Qm2Lp4Rs8T) ||
                        (oData && oData.Ab7Kx9Qm2Lp4Rs8T);
                    var oParsed = {};

                    if (typeof sRawResult === "string") {
                        try {
                            oParsed = JSON.parse(sRawResult);
                        } catch (e) {
                            oParsed = { Message: sRawResult };
                        }
                    } else if (typeof sRawResult === "object" && sRawResult !== null) {
                        oParsed = sRawResult;
                    }

                    var iNewInsId = Number(
                        oParsed.INSID ||
                        oParsed.RecordId ||
                        oParsed.InspectionId ||
                        oParsed.InspectionID ||
                        0
                    );

                    var fnFinishCreate = function () {
                        oInspectionModel.setProperty("/ui/busy", false);
                        //BusyIndicator.hide();
                        var sNumber = oParsed.InspectionNumber || "";
                        var sMsg = oParsed.Message || "Inspection is created successfully.";
                        // var sDisplayText = sNumber ? (sMsg + " (" + sNumber + ")") : sMsg;

                        MessageBox.success(sMsg, {
                            title: "Success",
                            onClose: function () {
                                this._resetForm();
                                if (this._oDialog) {
                                    this._oDialog.close();
                                }
                                var oView = this.getView();
                                var oCtrl = oView && oView.getController && oView.getController();
                                if (oCtrl && typeof oCtrl._loadInspections === "function") {
                                    oCtrl._loadInspections();
                                }
                            }.bind(this)
                        });
                    }.bind(this);

                    var aStagedAttachments = (oInspectionModel && oInspectionModel.getProperty("/attachments")) || [];

                    if (iNewInsId && aStagedAttachments.length > 0 && typeof this.uploadStagedAttachmentsForInspection === "function") {
                        this.uploadStagedAttachmentsForInspection(iNewInsId, fnFinishCreate);
                    } else {
                        fnFinishCreate();
                    }
                }.bind(this),
                error: function (oError) {
                    oInspectionModel.setProperty("/ui/busy", false);
                        //BusyIndicator.hide();
                    console.error("Create Inspection API failed (/Ab7Kx9Qm2Lp4Rs8T):", oError);
                    MessageBox.error("Failed to create inspection. Please try again.");
                }
            });
        }
    };
});