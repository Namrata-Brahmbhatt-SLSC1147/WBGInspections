sap.ui.define([], function () {
    "use strict";

    var REQUIRED_INSPECTION_FIELDS = [
        { key: "CCRDT", label: "Created Date", controlId: null },
        { key: "CCRTM", label: "Created Time", controlId: null },
        { key: "CCRBY", label: "Created By", controlId: null },
        { key: "INSTY", label: "Inspection Type", controlId: "inspectionTypeSelect" },
        { key: "BULID", label: "Building", controlId: "buildingSelect" },
        { key: "ASNTY", label: "Assignment Type", controlId: "assignToGroup" },
        { key: "SDUPI", label: "Assigned Inspector (UPI)", controlId: null },
        { key: "DUEDT", label: "Due Date", controlId: "dueDatePicker" },
        { key: "INSDT", label: "Inspection Date", controlId: "inspectionDatePicker" },
        { key: "INOBJ", label: "Inspection Objectives", controlId: "objectivesTextArea" }
    ];

    function _isPresent(vVal) {
        if (vVal === null || vVal === undefined) {
            return false;
        }
        if (typeof vVal === "string" && vVal.trim() === "") {
            return false;
        }
        return true;
    }

    return {
        /**
         * Validates that all required InspectionDetails fields are non-null / non-empty.
         *
         * @param {object} oInspectionDetails Built payload object from _buildInspectionPayload
         * @returns {{ valid: boolean, missingLabels: string[] }}
         */
        validateRequiredInspectionFields: function (oInspectionDetails) {
            var oDetails = oInspectionDetails || {};
            var aMissing = [];
            var that = this;

            REQUIRED_INSPECTION_FIELDS.forEach(function (oRule) {
                var vVal = oDetails[oRule.key];
                var bOk = _isPresent(vVal);

                if (oRule.key === "SDUPI" && bOk && !oDetails.SDUPI) {
                    bOk = false;
                }

                if (oRule.controlId && typeof that.byId === "function") {
                    var oCtrl = that.byId(oRule.controlId);
                    if (oCtrl && oCtrl.setValueState) {
                        oCtrl.setValueState(bOk ? "None" : "Error");
                        if (oCtrl.setValueStateText) {
                            oCtrl.setValueStateText(bOk ? "" : oRule.label + " is required.");
                        }
                    }
                }

                if (!bOk) {
                    aMissing.push(oRule.label + " (" + oRule.key + ")");
                }
            });

            /*
            * HSFP assignment requires both:
            * SFUPI = selected HSFP Inspector
            * SDUPI = Additional HSD Inspector
            */
            if (Number(oDetails.ASNTY) === 0) {
                var bHasHsfpInspector =
                    _isPresent(oDetails.SFUPI);

                var oHsfpControl =
                    typeof this.byId === "function"
                        ? this.byId(
                            "assignedHsfpInspectorInput"
                        )
                        : null;

                if (
                    oHsfpControl &&
                    oHsfpControl.setValueState
                ) {
                    oHsfpControl.setValueState(
                        bHasHsfpInspector
                            ? "None"
                            : "Error"
                    );

                    if (
                        oHsfpControl.setValueStateText
                    ) {
                        oHsfpControl.setValueStateText(
                            bHasHsfpInspector
                                ? ""
                                : "Assigned HSFP Inspector is required."
                        );
                    }
                }

                if (!bHasHsfpInspector) {
                    aMissing.push(
                        "Assigned HSFP Inspector (SFUPI)"
                    );
                }
            }

            // Also resolve SDUPI control highlight when missing
            if (!(_isPresent(oDetails.SDUPI)) && typeof this.byId === "function") {
                var sSdupiCtrlId = Number(oDetails.ASNTY) === 0
                    ? "additionalHsdInspectorInput"
                    : "assignedHsdInspectorInput";
                var oSdupiCtrl = this.byId(sSdupiCtrlId);
                if (oSdupiCtrl && oSdupiCtrl.setValueState) {
                    oSdupiCtrl.setValueState("Error");
                    if (oSdupiCtrl.setValueStateText) {
                        oSdupiCtrl.setValueStateText("Assigned Inspector (SDUPI) is required.");
                    }
                }
            }

            return {
                valid: aMissing.length === 0,
                missingLabels: aMissing
            };
        }
    };
});