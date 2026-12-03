sap.ui.define([
    "sap/m/SelectDialog",
    "sap/m/StandardListItem",
    "sap/m/CustomListItem",
    "sap/m/HBox",
    "sap/m/Text",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/m/MessageBox"
], function (
    SelectDialog,
    StandardListItem,
    CustomListItem,
    HBox,
    Text,
    Filter,
    FilterOperator,
    Sorter,
    MessageBox
) {
    "use strict";

    function _mapStaffRecord(oItem) {
        return {
            upi: oItem.STAFFUPI || "",
            email: oItem.STAFFEMAIL || "",
            jobTitle: oItem.JOBTI || "",
            vp: oItem.STAFFVP || "",
            unit: oItem.STAFFUNIT || "",
            name: oItem.STAFFNAME || "",
            dutyStation: oItem.DUTYSTATION || "",
            countryId: oItem.CCOID,
            isCoordinator: oItem.ISCOD,
            isReviewer: oItem.ISREW
        };
    }

    return {
        loadInspectorLists: function () {
            var oODataModel = this.getOwnerComponent().getModel();
            var oInspectionModel = this.getView().getModel("inspection");

            if (!oODataModel || !oInspectionModel) {
                return;
            }

            // 6. HSD list live search
            oODataModel.read("/Ad7Qm2Xv8Lp5Ks9T", {
                success: function (oResponse) {
                    var aHsdList = (oResponse.results || []).map(_mapStaffRecord);
                    oInspectionModel.setProperty("/hsdStaff", aHsdList);
                    oInspectionModel.setProperty("/hsdSuggestions", aHsdList.slice(0, 30));
                },
                error: function (oError) {
                    console.error("Error loading HSD list (/Ad7Qm2Xv8Lp5Ks9T):", oError);
                    MessageBox.error("Unable to load HSD Inspector list.");
                }
            });

            // oODataModel.read("/Zf4Hy8Wr1Nc6Mj3B", {
            //     success: function (oResponse) {
            //         var aHsfpList = (oResponse.results || []).map(_mapStaffRecord);
            //         oInspectionModel.setProperty("/hsfpStaff", aHsfpList);

            //         var vCountryId = oInspectionModel.getProperty("/form/countryId");
            //         var sCountry = oInspectionModel.getProperty("/form/country");

            //         if (vCountryId || sCountry) {
            //             this._filterHsfpInspectors(sCountry, vCountryId);
            //         } else {
            //             oInspectionModel.setProperty("/filteredHsfpStaff", aHsfpList);
            //             oInspectionModel.setProperty("/hsfpSuggestions", aHsfpList.slice(0, 30));
            //         }
            //     }.bind(this),
            //     error: function (oError) {
            //         console.error("Error loading HSFP list (/Zf4Hy8Wr1Nc6Mj3B):", oError);
            //         MessageBox.error("Unable to load HSFP Inspector list.");
            //     }
            // });     // 7. HSFP list live search

        },

        _loadHsfpInspectorsByCountry: function (vCountryId) {
            var oODataModel = this.getOwnerComponent().getModel();
            var oInspectionModel = this.getView().getModel("inspection");

            if (!oODataModel || !oInspectionModel) {
                return;
            }

            var nCountryId = Number(vCountryId);

            // Invalidate all previous HSFP requests.
            var iRequestId = (this._iHsfpRequestId || 0) + 1;
            this._iHsfpRequestId = iRequestId;

            // Clear previous country's inspectors immediately.
            oInspectionModel.setProperty("/hsfpStaff", []);
            oInspectionModel.setProperty("/filteredHsfpStaff", []);
            oInspectionModel.setProperty("/hsfpSuggestions", []);

            if (
                vCountryId === null ||
                vCountryId === undefined ||
                vCountryId === "" ||
                !Number.isInteger(nCountryId) ||
                nCountryId <= 0
            ) {
                oInspectionModel.setProperty("/hsfpStaff", []);
                oInspectionModel.setProperty("/filteredHsfpStaff", []);
                oInspectionModel.setProperty("/hsfpSuggestions", []);
                return;
            }


            oODataModel.read("/Zf4Hy8Wr1Nc6Mj3B", {
                filters: [
                    new Filter(
                        "CCOID",
                        FilterOperator.EQ,
                        nCountryId
                    )
                ],

                success: function (oResponse) {
                    if (iRequestId !== this._iHsfpRequestId) {
                        return;
                    }

                    var aHsfpList = (
                        (oResponse && oResponse.results) || []
                    ).map(_mapStaffRecord);

                    oInspectionModel.setProperty("/hsfpStaff", aHsfpList);
                    oInspectionModel.setProperty("/filteredHsfpStaff", aHsfpList);
                    oInspectionModel.setProperty(
                        "/hsfpSuggestions",
                        aHsfpList.slice(0, 30)
                    );
                }.bind(this),

                error: function (oError) {
                    if (iRequestId !== this._iHsfpRequestId) {
                        return;
                    }

                    console.error("HSFP Inspector API failed:", oError);

                    oInspectionModel.setProperty("/hsfpStaff", []);
                    oInspectionModel.setProperty("/filteredHsfpStaff", []);
                    oInspectionModel.setProperty("/hsfpSuggestions", []);

                    MessageBox.error("Unable to load HSFP Inspector list.");
                }.bind(this)
            });
        },

        _filterHsfpInspectors: function (
            sCountry,
            vCountryId
        ) {
            var oModel =
                this.getView().getModel("inspection");

            var aAllHsfp =
                oModel.getProperty("/hsfpStaff") || [];

            var aFiltered =
                aAllHsfp.filter(function (oStaff) {

                    if (
                        vCountryId !== undefined &&
                        vCountryId !== null &&
                        vCountryId !== ""
                    ) {
                        return (
                            String(oStaff.countryId) ===
                            String(vCountryId)
                        );
                    }

                    if (sCountry) {
                        return (
                            (oStaff.dutyStation || "")
                                .toLowerCase()
                                .indexOf(
                                    sCountry.toLowerCase()
                                ) !== -1
                        );
                    }

                    return true;
                });

            oModel.setProperty(
                "/filteredHsfpStaff",
                aFiltered
            );

            oModel.setProperty(
                "/hsfpSuggestions",
                aFiltered.slice(0, 30)
            );
        },

        _applyStaffSelection: function (
            oStaff,
            sRoleType
        ) {
            var oModel =
                this.getView().getModel("inspection");

            if (!oModel) {
                return;
            }

            if (!oStaff) {
                this._clearStaffDetails();
                return;
            }

            var sUpi = String(
                oStaff.upi ||
                oStaff.STAFFUPI ||
                oStaff.EMPUPI ||
                oStaff.id ||
                ""
            ).trim();

            var sName = String(
                oStaff.name ||
                oStaff.STAFFNAME ||
                sUpi
            ).trim();

            if (!sUpi) {
                console.error(
                    "SELECTED INSPECTOR HAS NO UPI",
                    {
                        roleType: sRoleType,
                        staff: oStaff
                    }
                );

                MessageBox.error(
                    "The selected Inspector does not contain a valid UPI."
                );

                return;
            }

            /*
             * Primary HSD Inspector
             */
            if (sRoleType === "HSD_PRIMARY") {
                oModel.setProperty(
                    "/form/assignedHsdInspector",
                    sName
                );

                oModel.setProperty(
                    "/form/assignedHsdInspectorId",
                    sUpi
                );

                oModel.setProperty(
                    "/validation/assignedHsdState",
                    "None"
                );

                oModel.setProperty(
                    "/validation/assignedHsdText",
                    ""
                );
            }

            /*
             * Primary HSFP Inspector
             */
            if (sRoleType === "HSFP_PRIMARY") {
                oModel.setProperty(
                    "/form/assignedHsfpInspector",
                    sName
                );

                oModel.setProperty(
                    "/form/assignedHsfpInspectorId",
                    sUpi
                );

                oModel.setProperty(
                    "/validation/assignedHsfpState",
                    "None"
                );

                oModel.setProperty(
                    "/validation/assignedHsfpText",
                    ""
                );
            }

            /*
             * Additional HSD Inspector for HSFP assignment
             */
            if (sRoleType === "HSD_ADDITIONAL") {
                oModel.setProperty(
                    "/form/additionalHsdInspector",
                    sName
                );

                oModel.setProperty(
                    "/form/additionalHsdInspectorId",
                    sUpi
                );

                oModel.setProperty(
                    "/validation/additionalHsdState",
                    "None"
                );

                oModel.setProperty(
                    "/validation/additionalHsdText",
                    ""
                );

                /*
                 * Additional HSD selection must not replace
                 * the primary HSFP employee details.
                 */
                oModel.updateBindings(true);

                return;
            }

            /*
             * Common fields represent the primary Inspector.
             */
            oModel.setProperty(
                "/form/staffUPI",
                sUpi
            );

            oModel.setProperty(
                "/form/staffEmail",
                oStaff.email ||
                oStaff.STAFFEMAIL ||
                ""
            );

            oModel.setProperty(
                "/form/staffPositionTitle",
                oStaff.jobTitle ||
                oStaff.JOBTI ||
                ""
            );

            this._fetchDecryptedEmployeeDetails(
                sUpi,
                oStaff
            );

            oModel.updateBindings(true);

            console.log(
                "INSPECTOR SELECTION SAVED",
                {
                    roleType: sRoleType,
                    name: sName,
                    upi: sUpi,

                    assignedHsdInspectorId:
                        oModel.getProperty(
                            "/form/assignedHsdInspectorId"
                        ),

                    assignedHsfpInspectorId:
                        oModel.getProperty(
                            "/form/assignedHsfpInspectorId"
                        ),

                    additionalHsdInspectorId:
                        oModel.getProperty(
                            "/form/additionalHsdInspectorId"
                        )
                }
            );
        },

        _suggestStaffList: function (oEvent, sSourcePath, sSuggestionPath) {
            var sQuery = (oEvent.getParameter("suggestValue") || "").toLowerCase().trim();
            var oModel = this.getView().getModel("inspection");
            var aSource = oModel.getProperty(sSourcePath) || [];

            var aFiltered = !sQuery ? aSource : aSource.filter(function (oStaff) {
                return (
                    (oStaff.name || "").toLowerCase().indexOf(sQuery) !== -1 ||
                    (oStaff.email || "").toLowerCase().indexOf(sQuery) !== -1 ||
                    (oStaff.upi || "").toLowerCase().indexOf(sQuery) !== -1 ||
                    (oStaff.jobTitle || "").toLowerCase().indexOf(sQuery) !== -1 ||
                    (oStaff.unit || "").toLowerCase().indexOf(sQuery) !== -1
                );
            });

            oModel.setProperty(sSuggestionPath, aFiltered.slice(0, 30));
        },

        onHsdInspectorSuggest: function (oEvent) {
            this._suggestStaffList(oEvent, "/hsdStaff", "/hsdSuggestions");
        },

        onAdditionalHsdInspectorSuggest: function (oEvent) {
            this._suggestStaffList(oEvent, "/hsdStaff", "/hsdSuggestions");
        },

        onHsfpInspectorSuggest: function (oEvent) {
            this._suggestStaffList(oEvent, "/filteredHsfpStaff", "/hsfpSuggestions");
        },

        _handleSuggestionPick: function (oEvent, sSourcePath, sRoleType) {
            var oItem = oEvent.getParameter("selectedItem");
            if (!oItem) {
                return;
            }
            var sUpi = oItem.getKey();
            var oModel = this.getView().getModel("inspection");
            var aSource = oModel.getProperty(sSourcePath) || [];
            var oStaff = aSource.find(function (oEntry) {
                return oEntry.upi === sUpi;
            });

            if (oStaff) {
                this._applyStaffSelection(oStaff, sRoleType);
            }
        },

        _getInspectorTargetConfig: function (sRoleKey) {
            // Map your inspector role / dialog context to the right /form fields
            var mConfig = {
                hsd: {
                    idProp: "assignedHsdInspectorId",
                    nameProp: "assignedHsdInspector",
                    emailProp: "assignedHsdInspectorEmail",
                    dutyStationProp: "assignedHsdDutyStation",
                    vpProp: "assignedHsdVp",
                    unitProp: "assignedHsdUnit"
                },
                additionalHsd: {
                    idProp: "additionalHsdInspectorId",
                    nameProp: "additionalHsdInspector",
                    emailProp: "additionalHsdInspectorEmail",
                    dutyStationProp: "additionalHsdDutyStation",
                    vpProp: "additionalHsdVp",
                    unitProp: "additionalHsdUnit"
                },
                hsfp: {
                    idProp: "assignedHsfpInspectorId",
                    nameProp: "assignedHsfpInspector",
                    emailProp: "assignedHsfpInspectorEmail",
                    dutyStationProp: "assignedHsfpDutyStation",
                    vpProp: "assignedHsfpVp",
                    unitProp: "assignedHsfpUnit"
                }
            };

            return mConfig[sRoleKey] || mConfig.hsd;
        },

        _fetchDecryptedEmployeeDetails: function (sStaffUpi, oFallbackStaff) {
            var oModel = this.getView().getModel("inspection");
            var oODataModel = this.getOwnerComponent().getModel();

            if (!oModel) {
                return;
            }

            var sFallbackDuty = (oFallbackStaff && (oFallbackStaff.dutyStation || oFallbackStaff.DUTYSTATION)) || "";
            var sFallbackVp = (oFallbackStaff && (oFallbackStaff.vp || oFallbackStaff.STAFFVP)) || "";
            var sFallbackUnit = (oFallbackStaff && (oFallbackStaff.unit || oFallbackStaff.STAFFUNIT)) || "";

            var fnApplyValues = function (sDuty, sVp, sUnit) {
                oModel.setProperty("/form/staffDutyStation", sDuty || sFallbackDuty);
                oModel.setProperty("/form/staffVP", sVp || sFallbackVp);
                oModel.setProperty("/form/staffUnit", sUnit || sFallbackUnit);
            };

            if (!sStaffUpi || !oODataModel) {
                fnApplyValues("", "", "");
                return;
            }

            var sTrimmedUpi = String(sStaffUpi).trim();
            oModel.setProperty("/ui/inspectorBusy", true);

            // Replace "EMPUPI" and "GET" with the exact parameter name and m:HttpMethod from $metadata
            oODataModel.callFunction("/Ak7Pm2Xq9Rv4Ts8W", {
                method: "GET",
                urlParameters: {
                    EMPUPI: sTrimmedUpi
                },
                success: function (oData) {
                    var vResult = (oData && oData.Ak7Pm2Xq9Rv4Ts8W) ||
                        (oData && oData.d && oData.d.Ak7Pm2Xq9Rv4Ts8W) ||
                        (oData && oData.d) ||
                        oData ||
                        {};

                    if (typeof vResult === "string") {
                        try {
                            vResult = JSON.parse(vResult);
                        } catch (e) {
                            vResult = {};
                        }
                    }

                    var oEmp = Array.isArray(vResult)
                        ? (vResult[0] || {})
                        : (vResult.results && vResult.results[0]) || vResult;

                    fnApplyValues(
                        oEmp.DUTYSTATION || oEmp.dutyStation,
                        oEmp.STAFFVP || oEmp.vp,
                        oEmp.STAFFUNIT || oEmp.unit
                    );
                    oModel.setProperty("/ui/inspectorBusy", false);
                },
                error: function (oError) {
                    console.error(
                        "Failed to fetch decrypted employee data via Ak7Pm2Xq9Rv4Ts8W for UPI:",
                        sTrimmedUpi,
                        oError && oError.responseText ? oError.responseText : oError
                    );
                    fnApplyValues("", "", "");
                    oModel.setProperty("/ui/inspectorBusy", false);
                }
            });
        },

        _applySelectedInspector: function (oSelectedEmp) {
            if (!oSelectedEmp) {
                return;
            }

            var sUpi = oSelectedEmp.STAFFUPI || oSelectedEmp.EMPUPI || oSelectedEmp.upi || oSelectedEmp.id || "";
            this._fetchDecryptedEmployeeDetails(sUpi, oSelectedEmp);
        },

        onInspectorConfirm: function (oEvent) {
            var oSelectedItem =
                oEvent.getParameter("selectedItem");

            if (!oSelectedItem) {
                return;
            }

            var oContext =
                oSelectedItem.getBindingContext(
                    "inspection"
                ) ||
                oSelectedItem.getBindingContext();

            if (!oContext) {
                return;
            }

            var oSelectedEmployee =
                oContext.getObject();

            var sRoleKey =
                this._sActiveInspectorRole || "hsd";

            var mRoleTypeMap = {
                hsd:
                    "HSD_PRIMARY",

                additionalHsd:
                    "HSD_ADDITIONAL",

                hsfp:
                    "HSFP_PRIMARY"
            };

            var sRoleType =
                mRoleTypeMap[sRoleKey] ||
                "HSD_PRIMARY";

            /*
            * Use the same selection function as all
            * other Inspector dialogs. This populates
            * the form and clears the correct validation.
            */
            this._applyStaffSelection(
                {
                    upi:
                        oSelectedEmployee.STAFFUPI ||
                        oSelectedEmployee.EMPUPI ||
                        oSelectedEmployee.upi ||
                        "",

                    name:
                        oSelectedEmployee.STAFFNAME ||
                        oSelectedEmployee.name ||
                        oSelectedItem.getTitle() ||
                        "",

                    email:
                        oSelectedEmployee.STAFFEMAIL ||
                        oSelectedEmployee.email ||
                        "",

                    jobTitle:
                        oSelectedEmployee.JOBTI ||
                        oSelectedEmployee.jobTitle ||
                        "",

                    dutyStation:
                        oSelectedEmployee.DUTYSTATION ||
                        oSelectedEmployee.dutyStation ||
                        "",

                    vp:
                        oSelectedEmployee.STAFFVP ||
                        oSelectedEmployee.vp ||
                        "",

                    unit:
                        oSelectedEmployee.STAFFUNIT ||
                        oSelectedEmployee.unit ||
                        ""
                },
                sRoleType
            );
        },

        onHsdInspectorSuggestionSelected: function (oEvent) {
            this._handleSuggestionPick(oEvent, "/hsdStaff", "HSD_PRIMARY");
        },

        onAdditionalHsdInspectorSuggestionSelected: function (oEvent) {
            this._handleSuggestionPick(oEvent, "/hsdStaff", "HSD_ADDITIONAL");
        },

        onHsfpInspectorSuggestionSelected: function (oEvent) {
            this._handleSuggestionPick(oEvent, "/filteredHsfpStaff", "HSFP_PRIMARY");
        },

        _openStaffDialog: function (sTitle, sModelPath, sRoleType) {
            var oDialog = new SelectDialog({
                title: sTitle,
                searchPlaceholder: "Search",
                items: {
                    path: sModelPath,
                    sorter: new Sorter("name", false),
                    template: new StandardListItem({
                        title: "{inspection>name}",
                        info: "{inspection>upi}"
                    })
                },

                liveChange: function (oEvent) {
                    var sValue = (
                        oEvent.getParameter("value") || ""
                    ).trim();

                    var oBinding =
                        oEvent.getSource().getBinding("items");

                    if (!oBinding) {
                        return;
                    }

                    if (!sValue) {
                        oBinding.filter([]);
                        return;
                    }

                    oBinding.filter([
                        new Filter({
                            filters: [
                                new Filter(
                                    "name",
                                    FilterOperator.Contains,
                                    sValue
                                ),
                                new Filter(
                                    "upi",
                                    FilterOperator.Contains,
                                    sValue
                                )
                            ],
                            and: false
                        })
                    ]);
                },

                confirm: function (oEvent) {
                    var oSelected =
                        oEvent.getParameter("selectedItem");

                    if (oSelected) {
                        var oStaff =
                            oSelected
                                .getBindingContext("inspection")
                                .getObject();

                        this._applyStaffSelection(
                            oStaff,
                            sRoleType
                        );
                    }
                }.bind(this)
            });

            oDialog.addStyleClass("centeredSelectDialogTitle");


            this.getView().addDependent(oDialog);
            oDialog.open();
        },

        onHsdInspectorValueHelp: function () {
            this._openStaffDialog("HSD Inspector", "inspection>/hsdStaff", "HSD_PRIMARY");
        },

        onAdditionalHsdInspectorValueHelp: function () {
            this._openStaffDialog("Additional HSD Inspector", "inspection>/hsdStaff", "HSD_ADDITIONAL");
        },

        onHsfpInspectorValueHelp: function () {
            this._openStaffDialog(
                "HSFP Inspector",
                "inspection>/filteredHsfpStaff",
                "HSFP_PRIMARY"
            );
        }
    };
});
