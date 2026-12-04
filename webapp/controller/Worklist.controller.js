sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/core/Fragment",
    "sap/m/Dialog",
    "sap/m/Button",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/AuthorizationMixin",
    "sls/wbg/ins/slsinswbginsptlall/controller/CreateInspection.controller"
], function (Controller, JSONModel, MessageToast, Fragment, Dialog, Button, AuthorizationMixin, CreateInspectionController) {
    "use strict";

    function _getEmptyFilters() {
        return {
            quickStatus: "",
            inspectionId: "",
            region: "",
            country: "",
            city: "",
            buildingCode: "",
            status: "",
            inspectionDate: "",
            dueDate: "",
            inspectionType: "",
            createdBy: "",
            calendarYear: "",
            fiscalYear: ""
        };
    }

    return Controller.extend("sls.wbg.ins.slsinswbginsptlall.controller.Worklist", Object.assign({}, AuthorizationMixin, {

        _getWorklistRoleState: function () {
            var oGlobalModel =
                this.getOwnerComponent().getModel("oGlobalModel");

            var sApplicationRole = String(
                oGlobalModel
                    ? oGlobalModel.getProperty("/role/roleLabel")
                    : ""
            )
                .trim()
                .toUpperCase();

            var oCurrentUser = oGlobalModel
                ? (
                    oGlobalModel.getProperty("/currentUser") ||
                    {}
                )
                : {};

            var bHsdApplication =
                sApplicationRole === "HSD";

            var bHsfpApplication =
                sApplicationRole === "HSFP";

            var bAdminApplication =
                sApplicationRole === "ADMIN";

            var bSessionHsd =
                Number(oCurrentUser.IS_HSD || 0) === 1;

            var bSessionHsfp =
                Number(oCurrentUser.IS_HSFP || 0) === 1;

            var bSessionAdmin =
                Number(oCurrentUser.IS_ADMIN || 0) === 1;

            var bSessionReviewer =
                Number(oCurrentUser.IS_REVIEWER || 0) === 1;

            var bSessionCoordinator =
                Number(oCurrentUser.IS_COORDINATOR || 0) === 1;

            return {
                applicationRole: sApplicationRole,

                isHsd:
                    bHsdApplication &&
                    bSessionHsd,

                isHsfp:
                    bHsfpApplication &&
                    bSessionHsfp,

                isAdmin:
                    // bAdminApplication &&
                    bSessionAdmin,

                isReviewer:
                    bHsdApplication &&
                    bSessionReviewer,

                isCoordinator:
                    bHsdApplication &&
                    bSessionCoordinator,

                canCreateInspection:
                    (
                        bHsdApplication &&
                        bSessionHsd
                    ) ||
                    (
                        bAdminApplication &&
                        bSessionAdmin
                    ),

                currentUser: oCurrentUser,

                currentUserUpi: this.normalizeUpi(
                    oGlobalModel
                        ? (
                            oGlobalModel.getProperty(
                                "/currentUserUpi"
                            ) ||
                            oCurrentUser.STAFFUPI
                        )
                        : ""
                )
            };
        },

        _getMyCaseSubToggles: function (oRoleState) {
            var sApplicationRole =
                String(
                    oRoleState.applicationRole || ""
                )
                    .trim()
                    .toUpperCase();

            /*
             * HSD Portal:
             * show every Sprint 1 workflow except
             * the Admin-only Under Review toggle.
             */
            if (sApplicationRole === "HSD") {
                return [
                    {
                        key: "CREATED_HSD",
                        label:
                            "Created: HSD Inspector Assigned"
                    },
                    // {
                    //     key: "CREATED_HSFP",
                    //     label:
                    //         "Created: HSFP Inspector Assigned"
                    // },
                    {
                        key: "ADDITIONAL_HSD",
                        label:
                            "Additional HSD Inspector Assigned"
                    },
                    {
                        key: "ASSIGN_REVIEWER",
                        label:
                            "Assign Reviewer"
                    },
                    {
                        key: "READY_FOR_REVIEW",
                        label:
                            "Ready for Review"
                    },
                    {
                        key: "EDIT_REQUESTED",
                        label:
                            "Edit Requested"
                    },
                    {
                        key: "REVIEW_COMPLETE",
                        label:
                            "Review Complete"
                    }
                ];
            }

            /*
             * HSFP Portal:
             * show only inspections assigned to the
             * current HSFP Inspector.
             */
            if (sApplicationRole === "HSFP") {
                return [
                    {
                        key: "CREATED_HSFP",
                        label:
                            "Created: HSFP Inspector Assigned"
                    }
                ];
            }

            /*
             * Admin Portal:
             * Under Review is the Admin-only workflow
             * for Change Reviewer.
             */
            if (sApplicationRole === "ADMIN") {
                return [
                    {
                        key: "UNDER_REVIEW",
                        label:
                            "Under Review"
                    }
                ];
            }

            return [];
        },

        onInit: function () {
            var oGlobalModel =
                this.getOwnerComponent().getModel("oGlobalModel");

            var oRoleState =
                this._getWorklistRoleState();

            var aMyCaseSubToggles =
                this._getMyCaseSubToggles(oRoleState);

            var sDefaultSubToggle =
                aMyCaseSubToggles.length
                    ? aMyCaseSubToggles[0].key
                    : "";

            var oWorklistModel = new JSONModel({
                ui: {
                    filterBarVisible: false,
                    activeSection: "Inspections",
                    scopeTab: "All Cases",

                    currentUserUpi:
                        oRoleState.currentUserUpi,

                    roleResolved:
                        oGlobalModel
                            ? oGlobalModel.getProperty(
                                "/role/resolved"
                            )
                            : false,

                    roleKey:
                        oGlobalModel
                            ? oGlobalModel.getProperty(
                                "/role/roleKey"
                            )
                            : "",

                    roleLabel:
                        oRoleState.applicationRole,

                    semanticObject:
                        oGlobalModel
                            ? oGlobalModel.getProperty(
                                "/role/semanticObject"
                            )
                            : "",

                    currentUser:
                        oRoleState.currentUser,

                    isHsd:
                        oRoleState.isHsd,

                    isHsfp:
                        oRoleState.isHsfp,

                    isAdmin:
                        oRoleState.isAdmin,

                    isReviewer:
                        oRoleState.isReviewer,

                    isCoordinator:
                        oRoleState.isCoordinator,

                    canCreateInspection:
                        oRoleState.canCreateInspection,

                    myCaseSubToggles:
                        aMyCaseSubToggles,

                    activeMyCaseSubToggle:
                        sDefaultSubToggle
                },
                kpi: {
                    OPEN: 0,
                    READY_FOR_REVIEW: 0,
                    UNDER_REVIEW: 0,
                    CLOSED: 0,
                    REDO: 0,
                    OVERDUE: 0
                },
                filters: _getEmptyFilters(),
                statusOptions: [],
                inspectionTypeOptions: [],
                inspections: [],
                allInspections: [],
                selectedInspection: null
            });
            this.getView().setModel(oWorklistModel, "worklist");

            this._onGlobalPropertyChange = function () {
                var oComponentGlobalModel =
                    this.getOwnerComponent().getModel(
                        "oGlobalModel"
                    );

                var oWorklistModelRef =
                    this.getView().getModel("worklist");

                if (
                    !oComponentGlobalModel ||
                    !oWorklistModelRef
                ) {
                    return;
                }

                var oUpdatedRoleState =
                    this._getWorklistRoleState();

                var aUpdatedSubToggles =
                    this._getMyCaseSubToggles(
                        oUpdatedRoleState
                    );

                var sCurrentSubToggle =
                    oWorklistModelRef.getProperty(
                        "/ui/activeMyCaseSubToggle"
                    );

                var bCurrentSubToggleAllowed =
                    aUpdatedSubToggles.some(function (
                        oSubToggle
                    ) {
                        return oSubToggle.key ===
                            sCurrentSubToggle;
                    });

                if (!bCurrentSubToggleAllowed) {
                    sCurrentSubToggle =
                        aUpdatedSubToggles.length
                            ? aUpdatedSubToggles[0].key
                            : "";
                }

                oWorklistModelRef.setProperty(
                    "/ui/roleResolved",
                    Boolean(
                        oComponentGlobalModel.getProperty(
                            "/role/resolved"
                        )
                    )
                );

                oWorklistModelRef.setProperty(
                    "/ui/roleKey",
                    oComponentGlobalModel.getProperty(
                        "/role/roleKey"
                    ) || ""
                );

                oWorklistModelRef.setProperty(
                    "/ui/roleLabel",
                    oUpdatedRoleState.applicationRole
                );

                oWorklistModelRef.setProperty(
                    "/ui/semanticObject",
                    oComponentGlobalModel.getProperty(
                        "/role/semanticObject"
                    ) || ""
                );

                oWorklistModelRef.setProperty(
                    "/ui/currentUser",
                    oUpdatedRoleState.currentUser
                );

                oWorklistModelRef.setProperty(
                    "/ui/currentUserUpi",
                    oUpdatedRoleState.currentUserUpi
                );

                oWorklistModelRef.setProperty(
                    "/ui/isHsd",
                    oUpdatedRoleState.isHsd
                );

                oWorklistModelRef.setProperty(
                    "/ui/isHsfp",
                    oUpdatedRoleState.isHsfp
                );

                oWorklistModelRef.setProperty(
                    "/ui/isAdmin",
                    oUpdatedRoleState.isAdmin
                );

                oWorklistModelRef.setProperty(
                    "/ui/isReviewer",
                    oUpdatedRoleState.isReviewer
                );

                oWorklistModelRef.setProperty(
                    "/ui/isCoordinator",
                    oUpdatedRoleState.isCoordinator
                );

                oWorklistModelRef.setProperty(
                    "/ui/canCreateInspection",
                    oUpdatedRoleState.canCreateInspection
                );

                oWorklistModelRef.setProperty(
                    "/ui/myCaseSubToggles",
                    aUpdatedSubToggles
                );

                oWorklistModelRef.setProperty(
                    "/ui/activeMyCaseSubToggle",
                    sCurrentSubToggle
                );
            }.bind(this);

            oGlobalModel.attachPropertyChange(this._onGlobalPropertyChange);
            this._onGlobalPropertyChange();

            // this._bindToggleClicks();
            if (oGlobalModel && oGlobalModel.getProperty("/role/resolved")) {
                this._loadInspections();
            }
        },

        onExit: function () {
            var oGlobalModel = this.getOwnerComponent().getModel("oGlobalModel");
            if (oGlobalModel && this._onGlobalPropertyChange) {
                oGlobalModel.detachPropertyChange(this._onGlobalPropertyChange);
            }
        },

        onAfterRendering: function () {
            this._syncToggleClasses();
        },

        // _bindToggleClicks: function () {
        //     var oModel = this.getView().getModel("worklist");

        //     ["tabInspections", "tabRiskRegister", "tabBuildingProfile"].forEach(function (sId) {
        //         var oCtrl = this.byId(sId);
        //         if (oCtrl) {
        //             oCtrl.addEventDelegate({
        //                 ontap: function () {
        //                     var sTab = oCtrl.data("tabKey");
        //                     oModel.setProperty("/ui/activeSection", sTab);
        //                     this._syncToggleClasses();
        //                     this.onGoFilter();
        //                 }.bind(this)
        //             });
        //         }
        //     }.bind(this));

        //     ["subTabAllCases", "subTabMyCases"].forEach(function (sId) {
        //         var oCtrl = this.byId(sId);
        //         if (oCtrl) {
        //             oCtrl.addEventDelegate({
        //                 ontap: function () {
        //                     var sScope = oCtrl.data("scopeKey");
        //                     oModel.setProperty(
        //                         "/ui/scopeTab",
        //                         sScope
        //                     );

        //                     this._syncToggleClasses();

        //                     if (sScope === "My Cases") {
        //                         var sSubToggle =
        //                             oModel.getProperty(
        //                                 "/ui/activeMyCaseSubToggle"
        //                             );

        //                         if (sSubToggle) {
        //                             this._loadRoleSpecificCases(
        //                                 sSubToggle
        //                             );
        //                         }
        //                     } else {
        //                         this._loadInspections();
        //                     }
        //                 }.bind(this)
        //             });
        //         }
        //     }.bind(this));

        //     var oSubBar = this.byId("myCasesSubToggleBar");
        //     if (oSubBar) {
        //         oSubBar.addEventDelegate({
        //             ontap: function (oEvent) {
        //                 var oTarget = oEvent.srcControl;
        //                 while (oTarget && oTarget !== oSubBar) {
        //                     if (oTarget.data && oTarget.data("subKey")) {
        //                         oModel.setProperty("/ui/activeMyCaseSubToggle", oTarget.data("subKey"));
        //                         this._syncToggleClasses();
        //                         this.onGoFilter();
        //                         break;
        //                     }
        //                     oTarget = oTarget.getParent();
        //                 }
        //             }.bind(this)
        //         });
        //     }
        // },

        _syncToggleClasses: function () {
            var oModel = this.getView().getModel("worklist");
            if (!oModel) {
                return;
            }

            var sSection = oModel.getProperty("/ui/activeSection");
            var sScope = oModel.getProperty("/ui/scopeTab");
            var sSubKey = oModel.getProperty("/ui/activeMyCaseSubToggle");

            var mSectionMap = {
                "Inspections": "tabInspections",
                "Risk Register": "tabRiskRegister",
                "Building Profile": "tabBuildingProfile"
            };
            Object.keys(mSectionMap).forEach(function (sKey) {
                var oCtrl = this.byId(mSectionMap[sKey]);
                if (oCtrl) {
                    oCtrl.toggleStyleClass("hsdPrimaryToggleActive", sKey === sSection);
                }
            }.bind(this));

            var oAll = this.byId("subTabAllCases");
            var oMy = this.byId("subTabMyCases");
            if (oAll) {
                oAll.toggleStyleClass("hsdSubToggleActive", sScope === "All Cases");
            }
            if (oMy) {
                oMy.toggleStyleClass("hsdSubToggleActive", sScope === "My Cases");
            }

            var oSubBar = this.byId("myCasesSubToggleBar");
            if (oSubBar && oSubBar.getItems) {
                oSubBar.getItems().forEach(function (oItem) {
                    oItem.toggleStyleClass("hsdSubToggleActive", oItem.data("subKey") === sSubKey);
                });
            }
        },

        _getCurrentUserUpi: function () {
            var oModel =
                this.getView().getModel("worklist");

            var sModelUpi =
                oModel &&
                oModel.getProperty(
                    "/ui/currentUserUpi"
                );

            if (sModelUpi) {
                return this.normalizeUpi(sModelUpi);
            }

            var oGlobalModel =
                this.getOwnerComponent().getModel(
                    "oGlobalModel"
                );

            var sGlobalUpi =
                oGlobalModel && (
                    oGlobalModel.getProperty(
                        "/currentUserUpi"
                    ) ||
                    oGlobalModel.getProperty(
                        "/currentUser/STAFFUPI"
                    )
                );

            return this.normalizeUpi(sGlobalUpi);
        },


        onPrimaryTogglePress: function (oEvent) {
            var oSource = oEvent.getSource();

            var sTabKey =
                oSource.data("tabKey") ||
                oSource.getText();

            var oModel =
                this.getView().getModel("worklist");

            oModel.setProperty(
                "/ui/activeSection",
                sTabKey
            );

            this._syncToggleClasses();
            this.onGoFilter();
        },

        _initSplitTableSync: function () {
            if (this._bSplitTableSynced) {
                return;
            }
            var oLeftPane = this.byId("frozenLeftPane");
            var oRightPane = this.byId("scrollableRightPane");
            var oLeftDom = oLeftPane && oLeftPane.getDomRef();
            var oRightDom = oRightPane && oRightPane.getDomRef();

            if (!oLeftDom || !oRightDom) {
                return;
            }

            this._bSplitTableSynced = true;
            var bSyncing = false;

            oLeftDom.addEventListener("scroll", function () {
                if (bSyncing) {
                    return;
                }
                bSyncing = true;
                oRightDom.scrollTop = oLeftDom.scrollTop;
                bSyncing = false;
            });

            oRightDom.addEventListener("scroll", function () {
                if (bSyncing) {
                    return;
                }
                bSyncing = true;
                oLeftDom.scrollTop = oRightDom.scrollTop;
                bSyncing = false;
            });
        },

        onMyCaseSubTogglePress: function (oEvent) {
            var sSubKey =
                oEvent.getSource().data("subKey");

            var oModel =
                this.getView().getModel("worklist");

            if (!oModel || !sSubKey) {
                return;
            }

            oModel.setProperty(
                "/ui/activeMyCaseSubToggle",
                sSubKey
            );

            this._syncToggleClasses();

            this._loadRoleSpecificCases(
                sSubKey
            );
        },

        onFrozenSelectionChange: function (oEvent) {
            var oRightTable = this.byId("inspectionsScrollTable");
            var oLeftTable = oEvent.getSource();
            if (!oRightTable || !oLeftTable) {
                return;
            }
            var aSelectedIds = oLeftTable.getSelectedItems().map(function (oItem) {
                var oCtx = oItem.getBindingContext("worklist");
                return oCtx && oCtx.getProperty("inspectionId");
            });
            oRightTable.getItems().forEach(function (oRightItem) {
                var oCtx = oRightItem.getBindingContext("worklist");
                var vId = oCtx && oCtx.getProperty("inspectionId");
                oRightItem.setSelected(aSelectedIds.indexOf(vId) !== -1);
            });
        },

        onCreateNewInspection: function () {
            var oWorklistModel =
                this.getView().getModel("worklist");

            var bRoleResolved =
                Boolean(
                    oWorklistModel &&
                    oWorklistModel.getProperty(
                        "/ui/roleResolved"
                    )
                );

            var bCanCreateInspection =
                Boolean(
                    oWorklistModel &&
                    oWorklistModel.getProperty(
                        "/ui/canCreateInspection"
                    )
                );

            if (!bRoleResolved) {
                MessageToast.show(
                    "Application role is not resolved."
                );

                return;
            }

            if (!bCanCreateInspection) {
                MessageToast.show(
                    "You are not authorized to create inspections."
                );

                return;
            }

            var oView = this.getView();
            var oComponent = this.getOwnerComponent();

            if (!this._oCreateInspectionController) {
                this._oCreateInspectionController = new CreateInspectionController();
                this._oCreateInspectionController.getView = function () {
                    return oView;
                };
                this._oCreateInspectionController.getOwnerComponent = function () {
                    return oComponent;
                };
                this._oCreateInspectionController.onInit();
            }

            if (!this._pCreateInspectionDialog) {
                this._pCreateInspectionDialog = Fragment.load({
                    id: oView.getId(),
                    name: "sls.wbg.ins.slsinswbginsptlall.view.Fragments.CreateInspection",
                    controller: this._oCreateInspectionController
                }).then(function (oContent) {
                    var oDialog = oContent.isA && oContent.isA("sap.m.Dialog")
                        ? oContent
                        : new Dialog({
                            title: "Create New Inspection",
                            contentWidth: "75rem",
                            contentHeight: "85%",
                            resizable: true,
                            draggable: true,
                            content: [oContent],
                            endButton: new Button({
                                text: "Close",
                                press: function () {
                                    oDialog.close();
                                }
                            })
                        });
                    oView.addDependent(oDialog);
                    this._oCreateInspectionController._oDialog = oDialog;
                    return oDialog;
                }.bind(this));
            }

            this._pCreateInspectionDialog.then(function (oDialog) {
                oDialog.open();
            });
        },

        _updateKpis: function (aRows) {
            var oModel = this.getView().getModel("worklist");
            var oKpi = {
                OPEN: 0,
                READY_FOR_REVIEW: 0,
                UNDER_REVIEW: 0,
                CLOSED: 0,
                REDO: 0,
                OVERDUE: 0
            };
            var sToday = new Date().toISOString().slice(0, 10);

            (aRows || []).forEach(function (oRow) {
                var sStatus = String(oRow.status || "").trim().toLowerCase();
                if (sStatus === "open" || sStatus.indexOf("created") === 0) {
                    oKpi.OPEN++;
                } else if (sStatus.indexOf("ready") !== -1) {
                    oKpi.READY_FOR_REVIEW++;
                } else if (sStatus.indexOf("under review") !== -1) {
                    oKpi.UNDER_REVIEW++;
                } else if (sStatus === "closed" || sStatus.indexOf("complete") !== -1) {
                    oKpi.CLOSED++;
                } else if (sStatus.indexOf("redo") !== -1 || sStatus.indexOf("edit") !== -1) {
                    oKpi.REDO++;
                }

                if (oRow.dueDate && String(oRow.dueDate).slice(0, 10) < sToday && sStatus !== "closed") {
                    oKpi.OVERDUE++;
                }
            });

            oModel.setProperty("/kpi", oKpi);
        },

        _loadInspections: function () {
            var oModel = this.getView().getModel("worklist");
            var oGlobalModel = this.getOwnerComponent().getModel("oGlobalModel");
            var oODataModel = this.getOwnerComponent().getModel();

            if (!oGlobalModel || !oGlobalModel.getProperty("/role/resolved") || !oODataModel) {
                oModel.setProperty("/inspections", []);
                oModel.setProperty("/allInspections", []);
                return;
            }

            oODataModel.read("/Ar8Kx5Qm2Lp7Vs9T", {
                success: function (oData) {
                    var aResults = (oData && oData.results) || [];

                    var aMapped = aResults
                        .filter(function (oItem) {
                            return Number(oItem.ISDEL) !== 1;
                        })
                        .map(function (oItem) {
                            var sInspector = oItem.SFUPI
                                ? (oItem.SDUPI ? oItem.SDUPI + " / " + oItem.SFUPI : oItem.SFUPI)
                                : (oItem.SDUPI || "");

                            return {
                                inspectionId: oItem.INSID,
                                inspectionNumber: oItem.INSNM || String(oItem.INSID || ""),
                                inspector: sInspector,
                                sdupi: oItem.SDUPI || "",
                                sfupi: oItem.SFUPI || "",
                                additionalHsdUpi: oItem.AHUPI || oItem.ADDITIONAL_HSD_UPI || "",
                                reviewer: oItem.REVID || oItem.REVUPI || "",
                                region: oItem.RGNCD || "",
                                regionId: oItem.REGID,
                                country: oItem.COUNTRY || "",
                                countryId: oItem.CCOID,
                                city: oItem.BLCTY || "",
                                buildingCode: oItem.BULCD || "",
                                buildingDescription: oItem.BULDSC || "",
                                buildingId: oItem.BULID,
                                buildingOccupancy: oItem.BLOCU !== null && oItem.BLOCU !== undefined ? oItem.BLOCU : "",
                                buildingArea: oItem.BLGRS,
                                buildingFloor: oItem.BLFLR,
                                status: oItem.INS_STATUS || "",
                                statusCode: oItem.STATS,
                                inspectionType: oItem.INS_TYPE || "",
                                createdBy: oItem.CRTBY_NAME || "",
                                inspectionTypeCode: oItem.INSTY,
                                facilitySubType: oItem.FAC_SUB || "",
                                facilitySubTypeCode: oItem.FASTY,
                                facilitySubTypeName: oItem.FAC_SUB || "",
                                inspectionDate: oItem.INSDT || "",
                                dueDate: oItem.DUEDT || "",
                                createdDate: oItem.CCRDT || "",
                                calendarYear: oItem.CYEAR !== null && oItem.CYEAR !== undefined ? String(oItem.CYEAR) : "",
                                fiscalYear: oItem.FYEAR !== null && oItem.FYEAR !== undefined ? String(oItem.FYEAR) : ""
                            };
                        });

                    oModel.setProperty("/allInspections", aMapped);
                    this._updateKpis(aMapped);
                    this.onGoFilter();
                }.bind(this),
                error: function (oError) {
                    console.error("Failed to load inspections (/Ar8Kx5Qm2Lp7Vs9T):", oError);
                }
            });
        },

        formatWorklistDate: function (vDate) {
            if (!vDate) {
                return "";
            }

            var oDate;

            if (vDate instanceof Date) {
                oDate = vDate;
            } else if (typeof vDate === "string") {
                var sDate = vDate.trim();

                // OData V2 date format: /Date(1795910400000)/
                var aODataMatch = /\/Date\((-?\d+)/.exec(sDate);

                if (aODataMatch) {
                    oDate = new Date(Number(aODataMatch[1]));
                } else {
                    // YYYY-MM-DD: preserve the calendar date.
                    var aIsoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(sDate);

                    if (aIsoMatch) {
                        return (
                            aIsoMatch[2] + "/" +
                            aIsoMatch[3] + "/" +
                            aIsoMatch[1].slice(-2)
                        );
                    }

                    oDate = new Date(sDate);
                }
            } else {
                oDate = new Date(vDate);
            }

            if (!oDate || isNaN(oDate.getTime())) {
                return "";
            }

            var sMonth = String(oDate.getMonth() + 1).padStart(2, "0");
            var sDay = String(oDate.getDate()).padStart(2, "0");
            var sYear = String(oDate.getFullYear()).slice(-2);

            return sMonth + "/" + sDay + "/" + sYear;
        },

        _loadRoleSpecificCases: function (sSubKey) {
            var oModel = this.getView().getModel("worklist");
            var oODataModel = this.getOwnerComponent().getModel();
            if (!oModel || !oODataModel) {
                return;
            }

            var sEntity;
            var mMyCasesApi = {
                CREATED_HSD:
                    "/Qa8Mv3Xk7Lp2Rt9W",

                CREATED_HSFP:
                    "/V2nX8qLp5Kr9Tm4W",

                ADDITIONAL_HSD:
                    "/M7rK2xQv9Lp4Ns8Z",

                ASSIGN_REVIEWER:
                    "/Rb5Ny1Hq8Kz4Ws6D",

                READY_FOR_REVIEW:
                    "/Tc7Lp9Vm2Xq5Kr8F",

                UNDER_REVIEW:
                    "/X5pN8vKq2Lm7Rs4T",

                EDIT_REQUESTED:
                    "/ge124xQv9Lp4Ns8Z",

                REVIEW_COMPLETE:
                    "/XLWIf817fneQ13kfe"
            };

            var sEntity =
                mMyCasesApi[sSubKey];

            if (!sEntity) {
                console.error(
                    "No My Cases API configured for:",
                    sSubKey
                );

                oModel.setProperty(
                    "/allInspections",
                    []
                );

                oModel.setProperty(
                    "/inspections",
                    []
                );

                return;
            }


            oModel.setProperty("/inspections", []);
            oODataModel.read(sEntity, {
                success: function (oData) {
                    var aResults = (oData && oData.results) || [];
                    console.log(
                        "MY CASES API RESPONSE",
                        {
                            subToggle:
                                sSubKey,

                            entity:
                                sEntity,

                            results:
                                oData && oData.results
                                    ? oData.results
                                    : []
                        }
                    );
                    var aMapped = aResults.filter(function (oItem) {
                        return Number(oItem.ISDEL) !== 1;
                    }).map(function (oItem) {
                        return {
                            inspectionId: oItem.INSID,
                            inspectionNumber: oItem.INSNM || String(oItem.INSID || ""),
                            inspector: oItem.SFUPI ? ((oItem.SDUPI || "") + " / " + oItem.SFUPI) : (oItem.SDUPI || ""),
                            sdupi: oItem.SDUPI || "",
                            sfupi: oItem.SFUPI || "",
                            additionalHsdUpi: oItem.AHUPI || oItem.ADDITIONAL_HSD_UPI || "",
                            reviewer: oItem.REVID || "",
                            region: oItem.RGNCD || "",
                            regionId: oItem.REGID,
                            country: oItem.COUNTRY || "",
                            countryId: oItem.CCOID,
                            city: oItem.BLCTY || "",
                            buildingCode: oItem.BULCD || "",
                            buildingId: oItem.BULID,
                            buildingOccupancy: oItem.BLOCU !== null && oItem.BLOCU !== undefined ? oItem.BLOCU : "",
                            buildingArea: oItem.BLGRS,
                            buildingFloor: oItem.BLFLR,
                            status: oItem.INS_STATUS || "",
                            statusCode: oItem.STATS,
                            inspectionType: oItem.INS_TYPE || "",
                            inspectionTypeCode: oItem.INSTY,
                            facilitySubType: oItem.FAC_SUB || "",
                            facilitySubTypeCode: oItem.FASTY,
                            inspectionDate: oItem.INSDT || "",
                            dueDate: oItem.DUEDT || "",
                            createdDate: oItem.CCRDT || "",
                            calendarYear: oItem.CYEAR !== null && oItem.CYEAR !== undefined ? String(oItem.CYEAR) : "",
                            fiscalYear: oItem.FYEAR !== null && oItem.FYEAR !== undefined ? String(oItem.FYEAR) : ""
                        };
                    });
                    oModel.setProperty("/allInspections", aMapped);
                    this._updateKpis(aMapped);
                    this.onGoFilter();
                }.bind(this),
                error: function (oError) {
                    console.error("Failed to load role-specific cases (" + sEntity + "):", oError);
                    oModel.setProperty("/allInspections", []);
                    oModel.setProperty("/inspections", []);
                }
            });
        },

        onQuickStatusPress: function (oEvent) {
            var oModel = this.getView().getModel("worklist");
            var sText = oEvent.getSource().getText();
            var bPressed = oEvent.getSource().getPressed();
            oModel.setProperty("/filters/quickStatus", bPressed ? sText : "");
            this.onGoFilter();
        },

        onToggleFilterBar: function () {
            var oModel = this.getView().getModel("worklist");
            var bCurrent = oModel.getProperty("/ui/filterBarVisible");
            oModel.setProperty("/ui/filterBarVisible", !bCurrent);
        },

        onClearFilters: function () {
            var oModel = this.getView().getModel("worklist");
            oModel.setProperty("/filters", _getEmptyFilters());
            this.onGoFilter();
        },

        _matchesHsdMyCaseSubToggle: function (
            oRow,
            sSubToggleKey,
            sUserUpi
        ) {
            var oWorklistModel =
                this.getView().getModel("worklist");

            var sCurrentUserUpi =
                this.normalizeUpi(sUserUpi);

            var sHsdUpi =
                this.normalizeUpi(
                    oRow.sdupi ||
                    oRow.SDUPI
                );

            var sHsfpUpi =
                this.normalizeUpi(
                    oRow.sfupi ||
                    oRow.SFUPI
                );

            var sAdditionalHsdUpi =
                this.normalizeUpi(
                    oRow.additionalHsdUpi ||
                    oRow.AHUPI ||
                    oRow.ADDITIONAL_HSD_UPI
                );

            var sReviewerUpi =
                this.normalizeUpi(
                    oRow.reviewer ||
                    oRow.REVID ||
                    oRow.REVUPI
                );

            var sStatusText = String(
                oRow.status ||
                oRow.INS_STATUS ||
                oRow.STATX ||
                ""
            )
                .trim()
                .toLowerCase();

            var nStatusCode = Number(
                oRow.statusCode !== undefined
                    ? oRow.statusCode
                    : oRow.STATS
            );

            var bIsCoordinator = Boolean(
                oWorklistModel &&
                oWorklistModel.getProperty(
                    "/ui/isCoordinator"
                )
            );

            var bIsAdmin = Boolean(
                oWorklistModel &&
                oWorklistModel.getProperty(
                    "/ui/isAdmin"
                )
            );

            var bAssignedHsd = Boolean(
                sCurrentUserUpi &&
                sHsdUpi &&
                sCurrentUserUpi === sHsdUpi
            );

            var bAssignedHsfp = Boolean(
                sCurrentUserUpi &&
                sHsfpUpi &&
                sCurrentUserUpi === sHsfpUpi
            );

            var bAssignedAdditionalHsd = Boolean(
                sCurrentUserUpi &&
                sAdditionalHsdUpi &&
                sCurrentUserUpi === sAdditionalHsdUpi
            );

            var bAssignedReviewer = Boolean(
                sCurrentUserUpi &&
                sReviewerUpi &&
                sCurrentUserUpi === sReviewerUpi
            );

            var bOpen =
                sStatusText.indexOf("open") !== -1 ||
                sStatusText.indexOf("created") !== -1;

            var bAssignReviewer =
                sStatusText.indexOf(
                    "assign reviewer"
                ) !== -1 ||
                nStatusCode === 13;

            var bUnderReview =
                sStatusText.indexOf(
                    "under review"
                ) !== -1 ||
                sStatusText.indexOf(
                    "ready for review"
                ) !== -1 ||
                nStatusCode === 14;

            var bEditRequested =
                sStatusText.indexOf(
                    "edit requested"
                ) !== -1 ||
                sStatusText.indexOf("redo") !== -1;

            var bReviewComplete =
                sStatusText.indexOf(
                    "review complete"
                ) !== -1 ||
                sStatusText.indexOf("closed") !== -1;

            switch (sSubToggleKey) {
                case "CREATED_HSD":
                    return bIsAdmin || (
                        bAssignedHsd &&
                        !sHsfpUpi &&
                        bOpen
                    );

                case "CREATED_HSFP":
                    return bIsAdmin || (
                        bAssignedHsfp &&
                        bOpen
                    );

                case "ADDITIONAL_HSD":
                    return bIsAdmin || (
                        bAssignedAdditionalHsd &&
                        bOpen
                    );

                case "READY_HSD":
                    return bIsAdmin || (
                        (
                            bAssignedHsd ||
                            bAssignedAdditionalHsd
                        ) &&
                        Boolean(sHsfpUpi)
                    );

                case "ASSIGN_REVIEWER":
                    /*
                    * Coordinator can see cases waiting for Reviewer
                    * assignment. The Reviewer must still be empty.
                    */
                    return (
                        bIsAdmin ||
                        bIsCoordinator
                    ) &&
                        bAssignReviewer;

                case "READY_FOR_REVIEW":
                    /*
                    * Reviewer sees only inspections assigned to
                    * the current session user.
                    */
                    return (
                        bAssignedReviewer &&
                        bUnderReview
                    );

                case "UNDER_REVIEW":
                    /*
                    * Under Review is an Admin workflow toggle.
                    * It is not the Reviewer toggle.
                    */
                    return (
                        bIsAdmin &&
                        bUnderReview
                    );
                case "EDIT_REQUESTED":
                    return bIsAdmin || (
                        (
                            bAssignedHsd ||
                            bAssignedAdditionalHsd
                        ) &&
                        bEditRequested
                    );

                case "REVIEW_COMPLETE":
                    return bIsAdmin || (
                        (
                            bAssignedHsd ||
                            bAssignedAdditionalHsd ||
                            bAssignedReviewer
                        ) &&
                        bReviewComplete
                    );

                default:
                    return true;
            }
        },

        onGoFilter: function () {
            var oModel = this.getView().getModel("worklist");
            var oFilters = oModel.getProperty("/filters") || {};
            var sScope = oModel.getProperty("/ui/scopeTab");
            var sSubToggleKey = oModel.getProperty("/ui/activeMyCaseSubToggle");
            var sUserUpi = this._getCurrentUserUpi();
            var aSource = oModel.getProperty("/allInspections") || [];
            var that = this;

            var aFiltered = aSource.filter(function (oRow) {
                if (sScope === "My Cases" && !that._matchesHsdMyCaseSubToggle(oRow, sSubToggleKey, sUserUpi)) {
                    return false;
                }
                if (sScope === "Completed" && (oRow.status || "").toLowerCase() !== "closed") {
                    return false;
                }
                if (oFilters.quickStatus && (oRow.status || "").toLowerCase() !== oFilters.quickStatus.toLowerCase()) {
                    return false;
                }
                if (oFilters.inspectionId && String(oRow.inspectionNumber || "").toLowerCase().indexOf(oFilters.inspectionId.trim().toLowerCase()) === -1) {
                    return false;
                }
                if (oFilters.region && String(oRow.region || "").toLowerCase().indexOf(oFilters.region.trim().toLowerCase()) === -1) {
                    return false;
                }
                if (oFilters.country && String(oRow.country || "").toLowerCase().indexOf(oFilters.country.trim().toLowerCase()) === -1) {
                    return false;
                }
                if (oFilters.city && String(oRow.city || "").toLowerCase().indexOf(oFilters.city.trim().toLowerCase()) === -1) {
                    return false;
                }
                if (oFilters.buildingCode && String(oRow.buildingCode || "").toLowerCase().indexOf(oFilters.buildingCode.trim().toLowerCase()) === -1) {
                    return false;
                }
                if (oFilters.status && String(oRow.status || "").toLowerCase() !== String(oFilters.status).toLowerCase()) {
                    return false;
                }
                if (oFilters.inspectionDate && String(oRow.inspectionDate || "").indexOf(String(oFilters.inspectionDate)) === -1) {
                    return false;
                }
                if (oFilters.dueDate && String(oRow.dueDate || "").indexOf(String(oFilters.dueDate)) === -1) {
                    return false;
                }
                if (oFilters.inspectionType && String(oRow.inspectionType || "").toLowerCase() !== String(oFilters.inspectionType).toLowerCase()) {
                    return false;
                }
                if (oFilters.calendarYear && String(oRow.calendarYear || "").indexOf(String(oFilters.calendarYear)) === -1) {
                    return false;
                }
                if (oFilters.fiscalYear && String(oRow.fiscalYear || "").indexOf(String(oFilters.fiscalYear)) === -1) {
                    return false;
                }
                return true;
            });

            oModel.setProperty("/inspections", aFiltered);
        },

        onSectionChange: function (oEvent) {
            var sSection = oEvent.getSource().getText();
            this.getView().getModel("worklist").setProperty("/ui/activeSection", sSection);
        },

        onScopeTabChange: function (oEvent) {
            var oSource = oEvent.getSource();

            var sScope =
                oSource.data("scopeKey") ||
                oSource.getText();

            var oModel =
                this.getView().getModel("worklist");

            oModel.setProperty(
                "/ui/scopeTab",
                sScope
            );

            this._syncToggleClasses();

            if (sScope === "My Cases") {
                var sSubToggle =
                    oModel.getProperty(
                        "/ui/activeMyCaseSubToggle"
                    );

                if (sSubToggle) {
                    this._loadRoleSpecificCases(
                        sSubToggle
                    );
                } else {
                    oModel.setProperty(
                        "/allInspections",
                        []
                    );

                    oModel.setProperty(
                        "/inspections",
                        []
                    );
                }

                return;
            }

            this._loadInspections();
        },

        onQuickSummary: function () {
            var oTable = this.byId("inspectionsTable");
            // var aSelected = oTable ? oTable.getSelectedItems() : [];
            var aIndices = oTable ? oTable.getSelectedIndices() : [];
            MessageToast.show("Selected rows: " + aIndices.length);
        },

        // -------------------Setting Button Open / Close -------------------
        onPressSettingButton: function () {
            this.AllInspection.openDialog();
        },

        onTableSettings: function () {
            MessageToast.show("Table settings");
        },

        onExportExcel: function () {
            MessageToast.show("Export to Excel");
        },

        onRowPress: function (oEvent) {
            var oItem = oEvent.getParameter("listItem") || oEvent.getSource();
            var oCtx = oItem && oItem.getBindingContext("worklist");
            if (!oCtx) {
                return;
            }

            var oRowData = Object.assign({}, oCtx.getObject());
            var oModel = this.getView().getModel("worklist");
            var sSourceSubToggle =
                oModel.getProperty(
                    "/ui/scopeTab"
                ) === "My Cases"
                    ? (
                        oModel.getProperty(
                            "/ui/activeMyCaseSubToggle"
                        ) || ""
                    )
                    : "ALL_CASES";

            var oSelectedInspection =
                Object.assign({}, oRowData, {
                    sourceSubToggle:
                        sSourceSubToggle
                });

            oModel.setProperty(
                "/selectedInspection",
                oSelectedInspection
            );

            // var sId = encodeURIComponent(oRowData.inspectionId || oRowData.inspectionNumber || "");
            var sId = encodeURIComponent(
                oSelectedInspection.inspectionId ||
                oSelectedInspection.inspectionNumber ||
                ""
            );
            this.getOwnerComponent().getRouter().navTo("RouteObject", {
                inspectionId: sId
            });
        },

        onCloseInspectionDetail: function () {
            if (this._pInspectionDetailDialog) {
                this._pInspectionDetailDialog.then(function (oDialog) {
                    oDialog.close();
                });
            }
        }
    }));
});