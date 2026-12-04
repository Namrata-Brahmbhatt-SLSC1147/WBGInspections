sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sls/wbg/ins/slsinswbginsptlall/model/models",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/BuildingMixin",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/SubmissionMixin",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/InspectorMixin",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/ValidationMixin",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/AttachmentMixin"
],
    function (
        Controller,
        models,
        MessageBox,
        MessageToast,
        Filter,
        FilterOperator,
        BuildingMixin,
        SubmissionMixin,
        InspectorMixin,
        ValidationMixin,
        AttachmentMixin
    ) {
        "use strict";

        return Controller.extend(
            "sls.wbg.ins.slsinswbginsptlall.controller.CreateInspection",
            Object.assign(
                {
                    onInit: function () {
                        var oInspectionModel = models.createInspectionModel();

                        this.getView().setModel(
                            oInspectionModel,
                            "inspection"
                        );

                        var oGlobalModel =
                            this.getOwnerComponent().getModel(
                                "oGlobalModel"
                            );

                        var oCurrentUser =
                            oGlobalModel
                                ? (
                                    oGlobalModel.getProperty(
                                        "/currentUser"
                                    ) || {}
                                )
                                : {};

                        oInspectionModel.setProperty(
                            "/form/createdBy",
                            oCurrentUser.STAFFNAME || ""
                        );

                        oInspectionModel.setProperty(
                            "/form/createdById",
                            oCurrentUser.STAFFUPI || ""
                        );

                        var oNow = new Date();

                        var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({
                            pattern: "yyyy-MM-dd"
                        });

                        var oTimeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
                            pattern: "HH:mm"
                        });

                        oInspectionModel.setProperty(
                            "/form/createdDate",
                            oDateFormat.format(oNow)
                        );

                        oInspectionModel.setProperty(
                            "/form/createdTime",
                            oTimeFormat.format(oNow)
                        );
                        this.loadMasterDropdowns();
                        this._loadTableColumnMetadata();
                        this._loadBuildingMasterData();
                        this.loadInspectorLists();
                        this._loadCoordinators().catch(function () {
                            // error logged in _loadcoordinators()
                        });
                        this.initAttachmentsModel(this.getView().getModel("inspection"));

                    },

                    onCreateInspectionDialogAfterOpen: function (oEvent) {
                        var oDialog = oEvent.getSource();

                        var aDatePickers = oDialog.findAggregatedObjects(
                            true,
                            function (oControl) {
                                if (
                                    !oControl ||
                                    !oControl.isA ||
                                    !oControl.isA("sap.m.DatePicker")
                                ) {
                                    return false;
                                }

                                var sId = oControl.getId();

                                return (
                                    sId.endsWith("--inspectionDatePicker") ||
                                    sId.endsWith("--dueDatePicker") ||
                                    sId === "inspectionDatePicker" ||
                                    sId === "dueDatePicker"
                                );
                            }
                        );

                        aDatePickers.forEach(function (oDatePicker) {
                            if (oDatePicker.data("manualEntryBlocked")) {
                                return;
                            }

                            var fnBlockInput = function (oBrowserEvent) {
                                var oTarget = oBrowserEvent.target;

                                /*
                                 * Block input only when the event originates
                                 * from the DatePicker text input.
                                 *
                                 * Do not block the calendar icon/button.
                                 */
                                if (
                                    oTarget &&
                                    oTarget.id &&
                                    oTarget.id.endsWith("-inner")
                                ) {
                                    oBrowserEvent.preventDefault();
                                    oBrowserEvent.stopPropagation();
                                }
                            };

                            oDatePicker.attachBrowserEvent(
                                "beforeinput",
                                fnBlockInput
                            );

                            oDatePicker.attachBrowserEvent(
                                "keydown",
                                fnBlockInput
                            );

                            oDatePicker.attachBrowserEvent(
                                "keypress",
                                fnBlockInput
                            );

                            oDatePicker.attachBrowserEvent(
                                "paste",
                                fnBlockInput
                            );

                            oDatePicker.attachBrowserEvent(
                                "drop",
                                fnBlockInput
                            );

                            oDatePicker.data(
                                "manualEntryBlocked",
                                true
                            );
                        });
                    },


                    _loadCoordinators: function () {
                        var oInspectionModel =
                            this.getView().getModel(
                                "inspection"
                            );

                        var oODataModel =
                            this.getOwnerComponent().getModel();

                        if (!oInspectionModel || !oODataModel) {
                            return Promise.reject(
                                new Error(
                                    "Inspection model or OData model is unavailable."
                                )
                            );
                        }

                        oInspectionModel.setProperty(
                            "/ui/coordinatorsLoading",
                            true
                        );

                        return new Promise(function (
                            resolve,
                            reject
                        ) {
                            oODataModel.read(
                                "/T8qL3xNm7Kv2Rp5W",
                                {
                                    success: function (oData) {
                                        var aRows =
                                            (
                                                oData &&
                                                oData.results
                                            ) || [];

                                        /*
                                        * If ISCOD is returned, retain
                                        * only Coordinator records.
                                        *
                                        * If the endpoint already returns
                                        * Coordinators only, retain all rows.
                                        */
                                        var aCoordinators =
                                            aRows.filter(function (
                                                oCoordinator
                                            ) {
                                                return (
                                                    oCoordinator.ISCOD ===
                                                    undefined ||
                                                    oCoordinator.ISCOD ===
                                                    null ||
                                                    Number(
                                                        oCoordinator.ISCOD
                                                    ) === 1
                                                );
                                            });

                                        var aCoordinatorNames =
                                            aCoordinators
                                                .map(function (
                                                    oCoordinator
                                                ) {
                                                    return String(
                                                        oCoordinator.STAFFNAME ||
                                                        ""
                                                    ).trim();
                                                })
                                                .filter(function (
                                                    sName
                                                ) {
                                                    return Boolean(sName);
                                                });

                                        /*
                                        * Remove duplicate names while
                                        * preserving backend order.
                                        */
                                        aCoordinatorNames =
                                            aCoordinatorNames.filter(
                                                function (
                                                    sName,
                                                    iIndex,
                                                    aNames
                                                ) {
                                                    return (
                                                        aNames.indexOf(
                                                            sName
                                                        ) === iIndex
                                                    );
                                                }
                                            );

                                        var sCoordinatorDisplay =
                                            aCoordinatorNames.join(
                                                ", "
                                            );

                                        oInspectionModel.setProperty(
                                            "/form/coordinator",
                                            sCoordinatorDisplay
                                        );

                                        oInspectionModel.setProperty(
                                            "/form/coordinators",
                                            aCoordinators
                                        );

                                        oInspectionModel.setProperty(
                                            "/ui/coordinatorsLoading",
                                            false
                                        );

                                        console.log(
                                            "CREATE INSPECTION COORDINATORS",
                                            {
                                                api:
                                                    "T8qL3xNm7Kv2Rp5W",

                                                rows:
                                                    aRows,

                                                coordinators:
                                                    aCoordinators,

                                                displayValue:
                                                    sCoordinatorDisplay
                                            }
                                        );

                                        resolve(aCoordinators);
                                    },

                                    error: function (oError) {
                                        oInspectionModel.setProperty(
                                            "/ui/coordinatorsLoading",
                                            false
                                        );

                                        oInspectionModel.setProperty(
                                            "/form/coordinator",
                                            ""
                                        );

                                        oInspectionModel.setProperty(
                                            "/form/coordinators",
                                            []
                                        );

                                        console.error(
                                            "Coordinator API failed " +
                                            "(/T8qL3xNm7Kv2Rp5W):",
                                            oError
                                        );

                                        reject(oError);
                                    }
                                }
                            );
                        });
                    },

                    /**
                     * Populates building information after a Building Code is selected.
                     */
                    onBuildingChange: function (oEvent) {

                        var sBuildingCode = oEvent.getSource().getSelectedKey();

                        var oModel = this.getView().getModel("inspection");

                        var aBuildings = oModel.getProperty("/buildings");

                        var oBuilding = aBuildings.find(function (oItem) {
                            return oItem.code === sBuildingCode;
                        });

                        if (!oBuilding) {
                            return;
                        }

                        oModel.setProperty("/form/buildingCode", oBuilding.code);
                        oModel.setProperty("/form/buildingId", oBuilding.id);

                        oModel.setProperty("/form/buildingName", oBuilding.name);
                        oModel.setProperty("/form/region", oBuilding.region);
                        oModel.setProperty("/form/regionId", oBuilding.regionId);
                        oModel.setProperty("/form/country", oBuilding.country);
                        oModel.setProperty("/form/city", oBuilding.city);
                        oModel.setProperty("/form/floor", oBuilding.floor);
                        oModel.setProperty("/form/area", oBuilding.area);
                        oModel.setProperty("/form/buildingOccupancy", oBuilding.occupancy);

                        oModel.setProperty("/form/countryId", oBuilding.countryId);

                        oModel.setProperty("/form/assignedHsfpInspector", "");
                        oModel.setProperty("/form/assignedHsfpInspectorId", "");

                        this._loadHsfpInspectorsByCountry(oBuilding.countryId);

                        oModel.setProperty(
                            "/validation/buildingCodeState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/buildingCodeText",
                            ""
                        );
                    },

                    /**
                     * Populates selected HSD Inspector information.
                     */
                    onHsdInspectorChange: function (oEvent) {
                        var sInspectorId = oEvent.getSource().getSelectedKey();
                        var oModel = this.getView().getModel("inspection");
                        var aInspectors = oModel.getProperty("/hsdInspectors");

                        var oInspector = aInspectors.find(function (oItem) {
                            return oItem.id === sInspectorId;
                        });

                        oModel.setProperty(
                            "/form/hsdInspectorId",
                            oInspector ? oInspector.id : ""
                        );
                        oModel.setProperty(
                            "/form/hsdInspectorName",
                            oInspector ? oInspector.name : ""
                        );
                        oModel.setProperty(
                            "/form/hsdInspectorEmail",
                            oInspector ? oInspector.email : ""
                        );
                    },

                    /**
                     * Shows or hides the HSFP Inspector section.
                     */
                    onIncludeHsfpSelect: function (oEvent) {
                        var bSelected = oEvent.getParameter("selected");
                        var oModel = this.getView().getModel("inspection");

                        if (!bSelected) {
                            oModel.setProperty("/form/hsfpInspectorId", "");
                            oModel.setProperty("/form/hsfpInspectorName", "");
                            oModel.setProperty("/form/hsfpInspectorEmail", "");

                            this.byId("hsfpInspectorSelect").setSelectedKey("");
                            this.byId("hsfpInspectorSelect").setValueState("None");
                        }
                    },

                    /**
                     * Populates selected HSFP Inspector information.
                     */
                    onHsfpInspectorChange: function (oEvent) {
                        var sInspectorId = oEvent.getSource().getSelectedKey();
                        var oModel = this.getView().getModel("inspection");
                        var aInspectors = oModel.getProperty("/filteredHsfpInspectors") || [];

                        var oInspector = aInspectors.find(function (oItem) {
                            return oItem.id === sInspectorId;
                        });

                        oModel.setProperty(
                            "/form/hsfpInspectorId",
                            oInspector ? oInspector.id : ""
                        );
                        oModel.setProperty(
                            "/form/hsfpInspectorName",
                            oInspector ? oInspector.name : ""
                        );
                        oModel.setProperty(
                            "/form/hsfpInspectorEmail",
                            oInspector ? oInspector.email : ""
                        );
                    },

                    _loadTableColumnMetadata: function () {
                        var oODataModel =
                            this.getOwnerComponent().getModel();

                        var oGlobalModel =
                            this.getOwnerComponent().getModel(
                                "oGlobalModel"
                            );
                        console.log("in met.")

                        if (!oODataModel || !oGlobalModel) {
                            console.log("fgfdgfdgdfddfg")
                            return;
                        }

                        oODataModel.read("/NrsHiBDeXLMlkddV", {
                            success: function (oData) {
                                var aResults =
                                    (oData && oData.results) || [];

                                var oFieldMaxLength = {};
                                console.log(aResults);

                                aResults.forEach(function (oItem) {
                                    var sMaxName =
                                        String(oItem.MAXNAME || "").trim();

                                    if (!sMaxName) {
                                        return;
                                    }

                                    oFieldMaxLength[sMaxName] = {
                                        length: Number(oItem.LENGTH) || 0,
                                        placeholder:
                                            oItem.PLACEHOLDER || ""
                                    };
                                });

                                oGlobalModel.setProperty(
                                    "/oField_MaxLength",
                                    oFieldMaxLength
                                );

                            },
                            error: function (oError) {
                                console.error(
                                    "Failed to load table column metadata " +
                                    "(/NrsHiBDeXLMlkddV):",
                                    oError
                                );
                            }
                        });
                        console.log(
                            this.getOwnerComponent()
                                .getModel("oGlobalModel")
                                .getProperty("/oField_MaxLength")
                        );
                    },

                    loadMasterDropdowns: function () {
                        var oODataModel = this.getOwnerComponent().getModel();
                        var oInspectionModel = this.getView().getModel("inspection");

                        if (!oODataModel || !oInspectionModel) {
                            return;
                        }

                        oODataModel.read("/K7mP2xN9Qd4Lw8Rs", {
                            success: function (oData) {
                                var aResults = (oData && oData.results) || [];

                                // Only active items (ISACT === 0), ordered by COLID
                                var aActive = aResults
                                    .filter(function (oItem) {
                                        return Number(oItem.ISACT) === 0;
                                    })
                                    .sort(function (a, b) {
                                        return (Number(a.COLID) || 0) - (Number(b.COLID) || 0);
                                    });

                                var mByType = {};
                                aActive.forEach(function (oItem) {
                                    var sType = oItem.DDTYP;
                                    if (!sType) {
                                        return;
                                    }
                                    if (!mByType[sType]) {
                                        mByType[sType] = [];
                                    }
                                    mByType[sType].push({
                                        key: Number(oItem.DDUID),
                                        id: Number(oItem.DDUID),
                                        ddtyp: sType,
                                        text: oItem.DDVAL,
                                        colId: oItem.COLID,
                                        helpText: oItem.HPTXT || ""
                                    });
                                });

                                Object.keys(mByType).forEach(function (sType) {
                                    // Facility Sub-Type keeps backend COLID ordering.
                                    if (sType === "FACILITIES_SUBTYPE") {
                                        return;
                                    }

                                    mByType[sType].sort(function (a, b) {
                                        var sAText = String(a.text || "").trim();
                                        var sBText = String(b.text || "").trim();

                                        // "Other" must always be last.
                                        var bAIsOther = sAText.toLowerCase() === "other";
                                        var bBIsOther = sBText.toLowerCase() === "other";

                                        if (bAIsOther && !bBIsOther) {
                                            return 1;
                                        }

                                        if (!bAIsOther && bBIsOther) {
                                            return -1;
                                        }

                                        return sAText.localeCompare(
                                            sBText,
                                            undefined,
                                            { sensitivity: "base" }
                                        );
                                    });
                                });



                                oInspectionModel.setProperty("/masterDropdowns", mByType);
                                oInspectionModel.setProperty("/inspectionTypes", mByType.INS_TYPE || []);
                                oInspectionModel.setProperty("/facilitiesSubTypes", mByType.FACILITIES_SUBTYPE || []);
                            },
                            error: function (oError) {
                                console.error("Failed to load master dropdowns (/K7mP2xN9Qd4Lw8Rs):", oError);
                            }
                        });
                    },

                    handleLiveChangeMaxLength: function (oEvent) {
                        var oControl = oEvent.getSource();
                        var sValue = oEvent.getParameter("value") || "";
                        var iMaxLength = Number(oControl.getMaxLength());

                        if (!iMaxLength || iMaxLength <= 0) {
                            return;
                        }

                        if (sValue.length >= iMaxLength) {
                            MessageToast.show(
                                "Maximum limit is " + iMaxLength + " characters",
                                {
                                    duration: 2000,
                                    width: "15em",
                                    my: "center bottom",
                                    at: "center bottom",
                                    of: window,
                                    offset: "0 -60"
                                }
                            );
                        }
                    },

                    /**
                     * Validates and submits the inspection.
                     */
                    onSubmit: function () {

                        // 1. Normal mandatory-field validation
                        if (!this._validateForm()) {
                            MessageBox.warning(
                                "Please fill all mandatory fields.",
                                {
                                    title: "Warning"
                                }
                            );
                            return;
                        }

                        // 2. Attachment validation
                        var aAttachments =
                            this.getView()
                                .getModel("inspection")
                                .getProperty("/attachments") || [];

                        if (!this._validateInlineAttachmentRows()) {
                            MessageBox.warning("Please add attachment.", {
                                title: "Warning"
                            });
                            return;
                        }

                        var oModel =
                            this.getView().getModel("inspection");

                        var oFormData =
                            oModel.getProperty("/form");

                        MessageBox.confirm(
                            "Are you sure you would like to submit?",
                            {
                                title: "Confirmation",
                                actions: [
                                    MessageBox.Action.YES,
                                    MessageBox.Action.NO
                                ],
                                emphasizedAction: MessageBox.Action.YES,
                                onClose: function (sAction) {
                                    if (
                                        sAction ===
                                        MessageBox.Action.YES
                                    ) {
                                        this._createInspection(
                                            oFormData
                                        );
                                    }
                                }.bind(this)
                            }
                        );
                    },

                    /**
                     * Resets the form after confirmation.
                     */
                    onClear: function () {
                        MessageBox.confirm(
                            "All entered information will be cleared. Do you want to continue?",
                            {
                                title: "Clear Form",

                                onClose: function (sAction) {
                                    if (sAction === MessageBox.Action.OK) {
                                        this._resetForm();
                                    }
                                }.bind(this)
                            }
                        );
                    },

                    _clearCreateInspectionUploadSet: function () {
                        var oView = this.getView();

                        /*
                         * First try normal view-local ID resolution.
                         */
                        var oUploadSet =
                            this.byId("idAddNewCaseUploadset");

                        /*
                         * If the UploadSet was created through a fragment with
                         * a different ID prefix, locate it among the current
                         * view's child controls.
                         */
                        if (!oUploadSet && oView) {
                            var aMatches =
                                oView.findAggregatedObjects(
                                    true,
                                    function (oControl) {
                                        if (
                                            !oControl ||
                                            !oControl.getId
                                        ) {
                                            return false;
                                        }

                                        var sControlId =
                                            oControl.getId();

                                        return (
                                            sControlId ===
                                            "idAddNewCaseUploadset" ||
                                            sControlId.endsWith(
                                                "--idAddNewCaseUploadset"
                                            )
                                        );
                                    }
                                );

                            oUploadSet =
                                aMatches.length
                                    ? aMatches[0]
                                    : null;
                        }

                        if (!oUploadSet) {
                            console.warn(
                                "Create Inspection UploadSet was not found."
                            );
                            return;
                        }

                        var aIncompleteItems =
                            oUploadSet.getIncompleteItems
                                ? oUploadSet
                                    .getIncompleteItems()
                                    .slice()
                                : [];

                        aIncompleteItems.forEach(function (oItem) {
                            if (oUploadSet.removeIncompleteItem) {
                                oUploadSet.removeIncompleteItem(
                                    oItem
                                );
                            }

                            oItem.destroy();
                        });

                        var aItems =
                            oUploadSet.getItems
                                ? oUploadSet
                                    .getItems()
                                    .slice()
                                : [];

                        aItems.forEach(function (oItem) {
                            if (oUploadSet.removeItem) {
                                oUploadSet.removeItem(oItem);
                            }

                            oItem.destroy();
                        });

                        console.log(
                            "CREATE INSPECTION UPLOADSET CLEARED",
                            {
                                controlId:
                                    oUploadSet.getId(),
                                items:
                                    oUploadSet.getItems
                                        ? oUploadSet.getItems()
                                        : [],
                                incompleteItems:
                                    oUploadSet.getIncompleteItems
                                        ? oUploadSet.getIncompleteItems()
                                        : []
                            }
                        );
                    },


                    /**
                     * Handles Cancel in the standalone Create Inspection app.
                     */
                    onCancel: function () {
                        MessageBox.warning(
                            "Are you sure you want to exit this tab without saving the changes?",
                            {
                                title: "Warning",
                                actions: [
                                    MessageBox.Action.YES,
                                    MessageBox.Action.NO
                                ],

                                onClose: function (sAction) {
                                    if (sAction === MessageBox.Action.YES) {
                                        this._resetForm();

                                        if (this._oDialog) {
                                            this._oDialog.close();
                                        }
                                        var oApp = this.getView().getParent();
                                        if (oApp && oApp.back) {
                                            oApp.back();
                                        }
                                    }
                                }.bind(this)
                            }
                        );
                    },

                    _validateInspectionDateRange: function () {
                        var oModel =
                            this.getView().getModel("inspection");

                        var oInspectionDatePicker =
                            this.byId("inspectionDatePicker");

                        var oDueDatePicker =
                            this.byId("dueDatePicker");

                        var bInspectionDateValid =
                            Boolean(
                                oInspectionDatePicker &&
                                oInspectionDatePicker.getValue() &&
                                oInspectionDatePicker.isValidValue() &&
                                oInspectionDatePicker.getDateValue()
                            );

                        var bDueDateValid =
                            Boolean(
                                oDueDatePicker &&
                                oDueDatePicker.getValue() &&
                                oDueDatePicker.isValidValue() &&
                                oDueDatePicker.getDateValue()
                            );

                        oModel.setProperty(
                            "/validation/inspectionDateState",
                            bInspectionDateValid
                                ? "None"
                                : "Error"
                        );

                        oModel.setProperty(
                            "/validation/inspectionDateText",
                            bInspectionDateValid
                                ? ""
                                : "Select a valid Inspection Date."
                        );

                        oModel.setProperty(
                            "/validation/dueDateState",
                            bDueDateValid
                                ? "None"
                                : "Error"
                        );

                        oModel.setProperty(
                            "/validation/dueDateText",
                            bDueDateValid
                                ? ""
                                : "Select a valid Due Date."
                        );

                        if (
                            !bInspectionDateValid ||
                            !bDueDateValid
                        ) {
                            return false;
                        }

                        var oInspectionDate =
                            oInspectionDatePicker.getDateValue();

                        var oDueDate =
                            oDueDatePicker.getDateValue();

                        var nInspectionDate =
                            new Date(
                                oInspectionDate.getFullYear(),
                                oInspectionDate.getMonth(),
                                oInspectionDate.getDate()
                            ).getTime();

                        var nDueDate =
                            new Date(
                                oDueDate.getFullYear(),
                                oDueDate.getMonth(),
                                oDueDate.getDate()
                            ).getTime();

                        if (nDueDate < nInspectionDate) {
                            oModel.setProperty(
                                "/validation/dueDateState",
                                "Error"
                            );

                            oModel.setProperty(
                                "/validation/dueDateText",
                                "Due Date cannot be earlier than Inspection Date."
                            );

                            return false;
                        }

                        return true;
                    },


                    onInspectionDateChange: function (oEvent) {
                        var oInspectionDatePicker = oEvent.getSource();

                        // IMPORTANT:
                        // DatePicker is inside the fragment, so resolve it from
                        // the fragment/view ID prefix instead of relying on this.byId().
                        var oDueDatePicker =
                            sap.ui.core.Fragment.byId(
                                this.getView().getId(),
                                "dueDatePicker"
                            ) || this.byId("dueDatePicker");

                        var oInspectionDate =
                            oInspectionDatePicker.getDateValue();

                        // Only validate the Inspection Date itself here.
                        // Do NOT validate Due Date just because Inspection Date changed.
                        if (
                            !oInspectionDate ||
                            !oInspectionDatePicker.isValidValue()
                        ) {
                            oInspectionDatePicker.setValueState("None");

                            if (oDueDatePicker) {
                                oDueDatePicker.setMinDate(null);
                            }

                            return;
                        }

                        oInspectionDatePicker.setValueState("None");

                        if (!oDueDatePicker) {
                            return;
                        }

                        // Remove time component.
                        var oMinDueDate = new Date(
                            oInspectionDate.getFullYear(),
                            oInspectionDate.getMonth(),
                            oInspectionDate.getDate()
                        );

                        // Rule:
                        // Due Date cannot be earlier than Inspection Date.
                        oDueDatePicker.setMinDate(oMinDueDate);

                        /*
                         * Do NOT call:
                         *
                         * this._validateCreateDateOrder();
                         *
                         * here.
                         *
                         * Full required/date validation happens on Submit.
                         */
                    },

                    onDueDateChange: function (oEvent) {
                        var oDatePicker =
                            oEvent.getSource();

                        var oModel =
                            this.getView().getModel("inspection");

                        var bValid =
                            Boolean(
                                oDatePicker.getValue() &&
                                oDatePicker.isValidValue() &&
                                oDatePicker.getDateValue()
                            );

                        oModel.setProperty(
                            "/validation/dueDateState",
                            bValid
                                ? "None"
                                : "Error"
                        );

                        oModel.setProperty(
                            "/validation/dueDateText",
                            bValid
                                ? ""
                                : "Select a valid Due Date."
                        );

                        if (bValid) {
                            this._validateCreateDateOrder();
                        }
                    },

                    _validateCreateDateOrder: function () {
                        var oModel =
                            this.getView().getModel("inspection");

                        var sInspectionDate = String(
                            oModel.getProperty(
                                "/form/inspectionDate"
                            ) || ""
                        ).trim();

                        var sDueDate = String(
                            oModel.getProperty(
                                "/form/dueDate"
                            ) || ""
                        ).trim();

                        var rIsoDate =
                            /^\d{4}-\d{2}-\d{2}$/;

                        var bInspectionDateValid =
                            rIsoDate.test(sInspectionDate);

                        var bDueDateValid =
                            rIsoDate.test(sDueDate);

                        /*
                         * Validate the actual calendar components,
                         * not only the yyyy-MM-dd string format.
                         */
                        if (bInspectionDateValid) {
                            var aInspectionParts =
                                sInspectionDate
                                    .split("-")
                                    .map(Number);

                            var oInspectionDate =
                                new Date(
                                    aInspectionParts[0],
                                    aInspectionParts[1] - 1,
                                    aInspectionParts[2]
                                );

                            bInspectionDateValid =
                                oInspectionDate.getFullYear() ===
                                aInspectionParts[0] &&
                                oInspectionDate.getMonth() ===
                                aInspectionParts[1] - 1 &&
                                oInspectionDate.getDate() ===
                                aInspectionParts[2];
                        }

                        if (bDueDateValid) {
                            var aDueParts =
                                sDueDate
                                    .split("-")
                                    .map(Number);

                            var oDueDate =
                                new Date(
                                    aDueParts[0],
                                    aDueParts[1] - 1,
                                    aDueParts[2]
                                );

                            bDueDateValid =
                                oDueDate.getFullYear() ===
                                aDueParts[0] &&
                                oDueDate.getMonth() ===
                                aDueParts[1] - 1 &&
                                oDueDate.getDate() ===
                                aDueParts[2];
                        }

                        oModel.setProperty(
                            "/validation/inspectionDateState",
                            bInspectionDateValid
                                ? "None"
                                : "Error"
                        );

                        oModel.setProperty(
                            "/validation/inspectionDateText",
                            bInspectionDateValid
                                ? ""
                                : "Select a valid Inspection Date."
                        );

                        oModel.setProperty(
                            "/validation/dueDateState",
                            bDueDateValid
                                ? "None"
                                : "Error"
                        );

                        oModel.setProperty(
                            "/validation/dueDateText",
                            bDueDateValid
                                ? ""
                                : "Select a valid Due Date."
                        );

                        if (
                            !bInspectionDateValid ||
                            !bDueDateValid
                        ) {
                            oModel.updateBindings(true);
                            return false;
                        }

                        /*
                         * ISO yyyy-MM-dd values can be compared safely
                         * after both values have been validated.
                         */
                        if (sDueDate < sInspectionDate) {
                            oModel.setProperty(
                                "/validation/inspectionDateState",
                                "None"
                            );

                            oModel.setProperty(
                                "/validation/inspectionDateText",
                                ""
                            );

                            oModel.setProperty(
                                "/validation/dueDateState",
                                "Error"
                            );

                            oModel.setProperty(
                                "/validation/dueDateText",
                                "Due Date cannot be earlier than Inspection Date."
                            );

                            oModel.updateBindings(true);
                            return false;
                        }

                        oModel.setProperty(
                            "/validation/inspectionDateState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/inspectionDateText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/dueDateState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/dueDateText",
                            ""
                        );

                        oModel.updateBindings(true);

                        return true;
                    },

                    onCreateObjectivesChange: function (oEvent) {
                        var oModel =
                            this.getView().getModel("inspection");

                        var sValue =
                            String(oEvent.getParameter("value") || "");

                        var sObjectives = sValue.trim();

                        oModel.setProperty(
                            "/validation/objectivesState",
                            sObjectives ? "None" : "Error"
                        );

                        oModel.setProperty(
                            "/validation/objectivesText",
                            sObjectives
                                ? ""
                                : "Inspection Objectives are required."
                        );

                        // Keep existing mandatory validation above
                        // and also apply the common max-length toast.
                        this.handleLiveChangeMaxLength(oEvent);
                    },

                    onCreateInspectionTypeChange: function (oEvent) {
                        var oModel =
                            this.getView().getModel("inspection");

                        var sInspectionType =
                            String(
                                oEvent.getSource()
                                    .getSelectedKey() || ""
                            ).trim();

                        oModel.setProperty(
                            "/form/inspectionType",
                            sInspectionType
                        );

                        oModel.setProperty(
                            "/validation/inspectionTypeState",
                            sInspectionType
                                ? "None"
                                : "Error"
                        );

                        oModel.setProperty(
                            "/validation/inspectionTypeText",
                            sInspectionType
                                ? ""
                                : "Select an Inspection Type."
                        );
                    },

                    /**
                     * Performs mandatory and date validation.
                     *
                     * @returns {boolean} Validation result
                     */
                    _validateForm: function () {
                        var oModel =
                            this.getView().getModel("inspection");

                        var oForm =
                            oModel.getProperty("/form") || {};
                        var aValidationErrors = [];

                        var bValid = true;

                        /*
                        * Clear every previous validation state.
                        */
                        oModel.setProperty(
                            "/validation/inspectionTypeState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/inspectionTypeText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/buildingCodeState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/buildingCodeText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/inspectionDateState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/inspectionDateText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/objectivesState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/objectivesText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/assignmentTypeState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/assignmentTypeText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/assignedHsdState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/assignedHsdText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/assignedHsfpState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/assignedHsfpText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/additionalHsdState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/additionalHsdText",
                            ""
                        );

                        oModel.setProperty(
                            "/validation/dueDateState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/dueDateText",
                            ""
                        );

                        /*
                        * Inspection Type:
                        * validate the selected backend master ID.
                        */
                        if (
                            oForm.inspectionType === null ||
                            oForm.inspectionType === undefined ||
                            String(
                                oForm.inspectionType
                            ).trim() === ""
                        ) {
                            oModel.setProperty(
                                "/validation/inspectionTypeState",
                                "Error"
                            );

                            oModel.setProperty(
                                "/validation/inspectionTypeText",
                                "Select an Inspection Type."
                            );
                            aValidationErrors.push(
                                "Inspection Type"
                            );

                            bValid = false;
                        }

                        /*
                        * Facilities Sub-Type remains optional.
                        */

                        /*
                        * Building:
                        * require the selected backend Building ID,
                        * not only display text.
                        */
                        if (
                            oForm.buildingId === null ||
                            oForm.buildingId === undefined ||
                            String(
                                oForm.buildingId
                            ).trim() === "" ||
                            !String(
                                oForm.buildingCode || ""
                            ).trim()
                        ) {
                            oModel.setProperty(
                                "/validation/buildingCodeState",
                                "Error"
                            );

                            oModel.setProperty(
                                "/validation/buildingCodeText",
                                "Select a Building Code from the value-help list."
                            );
                            aValidationErrors.push(
                                "Building Code / buildingId"
                            );

                            bValid = false;
                        }

                        /*
                        * Inspection Objectives.
                        */
                        if (
                            !String(
                                oForm.objectives || ""
                            ).trim()
                        ) {
                            oModel.setProperty(
                                "/validation/objectivesState",
                                "Error"
                            );

                            oModel.setProperty(
                                "/validation/objectivesText",
                                "Inspection Objectives are required."
                            );

                            aValidationErrors.push(
                                "Inspection Objectives"
                            );

                            bValid = false;
                        }

                        /*
                        * Assignment type.
                        */
                        var bAssignmentTypeValid =
                            oForm.assignTo === "HSD" ||
                            oForm.assignTo === "HSFP";

                        if (!bAssignmentTypeValid) {
                            oModel.setProperty(
                                "/validation/assignmentTypeState",
                                "Error"
                            );

                            oModel.setProperty(
                                "/validation/assignmentTypeText",
                                "Select HSD Inspector or HSFP Inspector."
                            );

                            aValidationErrors.push(
                                "Assign To / assignTo"
                            );

                            bValid = false;
                        }

                        /*
                        * HSD assignment.
                        */
                        if (oForm.assignTo === "HSD") {
                            if (
                                !String(
                                    oForm.assignedHsdInspectorId ||
                                    ""
                                ).trim()
                            ) {
                                oModel.setProperty(
                                    "/validation/assignedHsdState",
                                    "Error"
                                );

                                oModel.setProperty(
                                    "/validation/assignedHsdText",
                                    "Select an HSD Inspector."
                                );

                                aValidationErrors.push(
                                    "Assigned HSD Inspector UPI"
                                );

                                bValid = false;
                            }
                        }

                        /*
                        * HSFP assignment.
                        */
                        if (oForm.assignTo === "HSFP") {
                            if (
                                !String(
                                    oForm.assignedHsfpInspectorId ||
                                    ""
                                ).trim()
                            ) {
                                oModel.setProperty(
                                    "/validation/assignedHsfpState",
                                    "Error"
                                );

                                oModel.setProperty(
                                    "/validation/assignedHsfpText",
                                    "Select an HSFP Inspector."
                                );
                                aValidationErrors.push(
                                    "Assigned HSFP Inspector UPI"
                                );

                                bValid = false;
                            }

                            if (
                                !String(
                                    oForm.additionalHsdInspectorId ||
                                    ""
                                ).trim()
                            ) {
                                oModel.setProperty(
                                    "/validation/additionalHsdState",
                                    "Error"
                                );

                                oModel.setProperty(
                                    "/validation/additionalHsdText",
                                    "Select an Additional HSD Inspector."
                                );

                                aValidationErrors.push(
                                    "Additional HSD Inspector UPI"
                                );

                                bValid = false;
                            }
                        }
                        if (!this._validateCreateDateOrder()) {
                            var sInspectionDateError =
                                oModel.getProperty(
                                    "/validation/inspectionDateText"
                                );

                            var sDueDateError =
                                oModel.getProperty(
                                    "/validation/dueDateText"
                                );

                            if (sInspectionDateError) {
                                aValidationErrors.push(
                                    sInspectionDateError
                                );
                            }

                            if (sDueDateError) {
                                aValidationErrors.push(
                                    sDueDateError
                                );
                            }

                            bValid = false;
                        }

                        /*
                        * Force validation bindings to update before
                        * the MessageBox overlays the form.
                        */

                        oModel.setProperty(
                            "/validation/errors",
                            aValidationErrors
                        );

                        console.log(
                            "CREATE INSPECTION VALIDATION RESULT",
                            {
                                valid:
                                    bValid,

                                errors:
                                    aValidationErrors,

                                form: {
                                    inspectionType:
                                        oForm.inspectionType,

                                    buildingId:
                                        oForm.buildingId,

                                    buildingCode:
                                        oForm.buildingCode,

                                    objectives:
                                        oForm.objectives,

                                    assignTo:
                                        oForm.assignTo,

                                    assignToIndex:
                                        oForm.assignToIndex,

                                    assignedHsdInspector:
                                        oForm.assignedHsdInspector,

                                    assignedHsdInspectorId:
                                        oForm.assignedHsdInspectorId,

                                    assignedHsfpInspector:
                                        oForm.assignedHsfpInspector,

                                    assignedHsfpInspectorId:
                                        oForm.assignedHsfpInspectorId,

                                    additionalHsdInspector:
                                        oForm.additionalHsdInspector,

                                    additionalHsdInspectorId:
                                        oForm.additionalHsdInspectorId,

                                    inspectionDate:
                                        oForm.inspectionDate,

                                    dueDate:
                                        oForm.dueDate
                                }
                            }
                        );
                        oModel.updateBindings(true);

                        return bValid;
                    },

                    _clearControlValueState: function (sControlId) {
                        var oControl =
                            this.byId(sControlId);

                        if (
                            oControl &&
                            oControl.setValueState
                        ) {
                            oControl.setValueState("None");

                            if (oControl.setValueStateText) {
                                oControl.setValueStateText("");
                            }
                        }
                    },

                    /**
                     * Validates one required control.
                     */
                    _validateRequiredControl: function (sControlId, vValue, sMessage) {
                        var oControl = this.byId(sControlId);
                        var bValid = Boolean(vValue);

                        if (oControl) {
                            oControl.setValueState(
                                bValid ? "None" : "Error"
                            );

                            oControl.setValueStateText(
                                bValid ? "" : sMessage
                            );
                        }

                        return bValid;
                    },


                    onAssignToChange: function (oEvent) {
                        var iIndex =
                            oEvent.getParameter("selectedIndex");

                        var oModel =
                            this.getView().getModel("inspection");

                        var sAssignTo =
                            iIndex === 0
                                ? "HSD"
                                : "HSFP";

                        oModel.setProperty("/form/assignToIndex", iIndex);

                        oModel.setProperty(
                            "/form/assignTo",
                            sAssignTo
                        );

                        /*
                        * Clear all previous Inspector selections,
                        * including their backend UPI values.
                        */
                        [
                            "assignedHsdInspector",
                            "assignedHsdInspectorId",
                            "assignedHsfpInspector",
                            "assignedHsfpInspectorId",
                            "additionalHsdInspector",
                            "additionalHsdInspectorId",
                            "staffUPI",
                            "staffEmail",
                            "staffPositionTitle",
                            "staffDutyStation",
                            "staffVP",
                            "staffUnit"
                        ].forEach(function (sField) {
                            oModel.setProperty(
                                "/form/" + sField,
                                ""
                            );
                        });

                        /*
                        * Assignment type is now valid.
                        */
                        oModel.setProperty(
                            "/validation/assignmentTypeState",
                            "None"
                        );

                        oModel.setProperty(
                            "/validation/assignmentTypeText",
                            ""
                        );

                        if (sAssignTo === "HSD") {
                            /*
                            * HSFP controls become hidden.
                            * Clear their validation states.
                            */
                            oModel.setProperty(
                                "/validation/assignedHsfpState",
                                "None"
                            );

                            oModel.setProperty(
                                "/validation/assignedHsfpText",
                                ""
                            );

                            oModel.setProperty(
                                "/validation/additionalHsdState",
                                "None"
                            );

                            oModel.setProperty(
                                "/validation/additionalHsdText",
                                ""
                            );
                        } else {
                            /*
                            * Regular HSD control becomes hidden.
                            * Clear its validation state.
                            */
                            oModel.setProperty(
                                "/validation/assignedHsdState",
                                "None"
                            );

                            oModel.setProperty(
                                "/validation/assignedHsdText",
                                ""
                            );
                        }

                        oModel.updateBindings(true);
                    },

                    _clearStaffDetails: function () {
                        var oModel = this.getView().getModel("inspection");

                        [
                            "staffUPI",
                            "staffEmail",
                            "staffPositionTitle",
                            "staffDutyStation",
                            "staffVP",
                            "staffUnit"
                        ].forEach(function (sField) {
                            oModel.setProperty("/form/" + sField, "");
                        });
                    },


                    /**
                     * Clears read-only building fields.
                     */
                    _clearBuildingDetails: function () {
                        var oModel = this.getView().getModel("inspection");

                        [
                            "buildingCode",
                            "buildingName",
                            "region",
                            "country",
                            "city",
                            "floor",
                            "area",
                            "buildingOccupancy"
                        ].forEach(function (sProperty) {
                            oModel.setProperty(
                                "/form/" + sProperty,
                                ""
                            );
                        });

                        oModel.setProperty(
                            "/filteredHsfpInspectors",
                            []
                        );
                    },

                    /**
                     * Resets the Create Inspection form.
                     */
                    _resetForm: function () {
                        var oModel =
                            this.getView().getModel("inspection");

                        if (!oModel) {
                            return;
                        }

                        var oFreshModel =
                            models.createInspectionModel();

                        var oFreshForm =
                            oFreshModel.getProperty("/form");

                        var oGlobalModel =
                            this.getOwnerComponent().getModel(
                                "oGlobalModel"
                            );

                        var oCurrentUser =
                            oGlobalModel
                                ? (
                                    oGlobalModel.getProperty(
                                        "/currentUser"
                                    ) || {}
                                )
                                : {};

                        var oNow = new Date();

                        var oDateFormat =
                            sap.ui.core.format.DateFormat
                                .getDateInstance({
                                    pattern: "yyyy-MM-dd"
                                });

                        var oTimeFormat =
                            sap.ui.core.format.DateFormat
                                .getTimeInstance({
                                    pattern: "HH:mm"
                                });

                        /*
                        * Reapply values that must remain populated
                        * after the form is reset.
                        */
                        oFreshForm.createdBy =
                            oCurrentUser.STAFFNAME || "";

                        oFreshForm.createdById =
                            oCurrentUser.STAFFUPI || "";

                        oFreshForm.createdDate =
                            oDateFormat.format(oNow);

                        oFreshForm.createdTime =
                            oTimeFormat.format(oNow);

                        /*
                        * Coordinator must come from the API.
                        * Do not set a static Coordinator value here.
                        */
                        oFreshForm.coordinator = "";
                        oFreshForm.coordinators = [];

                        /*
                        * Reset the form while preserving already-loaded
                        * master lists stored outside /form.
                        */
                        oModel.setProperty(
                            "/form",
                            oFreshForm
                        );

                        oModel.setProperty(
                            "/validation",
                            oFreshModel.getProperty(
                                "/validation"
                            ) || {
                                inspectionTypeState: "None",
                                inspectionTypeText: "",

                                buildingCodeState: "None",
                                buildingCodeText: "",

                                inspectionDateState: "None",
                                inspectionDateText: "",

                                objectivesState: "None",
                                objectivesText: "",

                                assignmentTypeState: "None",
                                assignmentTypeText: "",

                                assignedHsdState: "None",
                                assignedHsdText: "",

                                assignedHsfpState: "None",
                                assignedHsfpText: "",

                                additionalHsdState: "None",
                                additionalHsdText: "",

                                dueDateState: "None",
                                dueDateText: ""
                            }
                        );

                        oModel.setProperty(
                            "/buildingSuggestions",
                            []
                        );

                        this._iHsfpRequestId = (this._iHsfpRequestId || 0) + 1;

                        oModel.setProperty("/hsfpStaff", []);
                        oModel.setProperty("/filteredHsfpStaff", []);

                        oModel.setProperty("/hsfpSuggestions", []);

                        oModel.setProperty(
                            "/attachments",
                            []
                        );

                        this._clearCreateInspectionUploadSet();

                        /*
                        * Reload Coordinator data from
                        * T8qL3xNm7Kv2Rp5W after the reset.
                        */
                        this._loadCoordinators()
                            .catch(function () {
                                // Error is handled in _loadCoordinators().
                            });

                        console.log(
                            "AFTER RESET ATTACHMENTS:",
                            oModel.getProperty("/attachments")
                        );

                        var oUploadSet =
                            this.byId("idAddNewCaseUploadset");

                        console.log(
                            "AFTER RESET UPLOADSET:",
                            {
                                control: oUploadSet,
                                items:
                                    oUploadSet && oUploadSet.getItems
                                        ? oUploadSet.getItems()
                                        : [],
                                incompleteItems:
                                    oUploadSet &&
                                        oUploadSet.getIncompleteItems
                                        ? oUploadSet.getIncompleteItems()
                                        : []
                            }
                        );

                    },
                },
                BuildingMixin,
                SubmissionMixin,
                InspectorMixin,
                ValidationMixin,
                AttachmentMixin
            )
        );
    });
