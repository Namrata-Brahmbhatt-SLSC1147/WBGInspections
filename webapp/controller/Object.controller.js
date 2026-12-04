sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/odata/v2/ODataModel",
    "sap/ui/core/routing/History",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/TextArea",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Label",
    "sap/m/SelectDialog",
    "sap/m/StandardListItem",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/AttachmentMixin",
    "sls/wbg/ins/slsinswbginsptlall/controller/mixins/AuthorizationMixin",
], function (
    Controller,
    JSONModel,
    ODataModel,
    History,
    MessageBox,
    MessageToast,
    TextArea,
    Dialog,
    Button,
    Label,
    SelectDialog,
    StandardListItem,
    Filter,
    FilterOperator,
    Spreadsheet,
    AttachmentMixin,
    AuthorizationMixin
) {
    "use strict";

    return Controller.extend("sls.wbg.ins.slsinswbginsptlall.controller.Object", Object.assign({}, AttachmentMixin, AuthorizationMixin, {

        onInit: function () {
            var oObjectModel = new JSONModel({
                activeTab: "summary",
                summarySubTab: "workflow",
                summaryList: [],
                filteredSummaryList: [],
                changeHistory: [],
                attachments: [],
                reviewers: [],
                reviewerSuggestions: [],

                reviewersLoaded: false,
                reviewersLoading: false,

                inspectionTypes: [],
                facilitiesSubTypes: [],
                buildings: [],
                buildingSuggestions: [],

                masterDataLoaded: false,
                masterDataLoading: false,
                buildingMasterLoaded: false,
                buildingMasterLoading: false,

                selectedReviewerUpi: "",
                selectedReviewerName: "",
                editRequestComment: "",
                authorization: {
                    currentUserUpi: "",
                    roles: {},
                    lifecycle: {},
                    capabilities: {
                        view: false,
                        addEditAttachments: false,
                        editDetails: false
                    }
                },
                validation: {
                    inspectionTypeState: "None",
                    inspectionTypeText: "",

                    buildingCodeState: "None",
                    buildingCodeText: "",

                    inspectionDateState: "None",
                    inspectionDateText: "",

                    objectivesState: "None",
                    objectivesText: "",

                    dueDateState: "None",
                    dueDateText: ""
                },
                editable: false,
                busy: false
            });
            this.getView().setModel(oObjectModel, "object");
            this.initAttachmentsModel(oObjectModel, "attachments");

            var oRouter = this.getOwnerComponent().getRouter();
            if (oRouter) {
                oRouter.getRoute("RouteObject").attachPatternMatched(this._onObjectMatched, this);
            }
        },

        _onObjectMatched: function (oEvent) {
            var sInspectionId = decodeURIComponent(oEvent.getParameter("arguments").inspectionId || "");
            this._sCurrentInspectionId = "";

            if (/^\d+$/.test(sInspectionId)) {
                this._sCurrentInspectionId =
                    sInspectionId;
            }
            var oObjectModel = this.getView().getModel("object");

            this._loadObjectMasterDropdowns()
                .catch(function () {
                    MessageBox.error(
                        "Unable to load Inspection master data."
                    );
                });

            this._loadObjectBuildingMaster()
                .catch(function () {
                    MessageBox.error(
                        "Unable to load Building Master data."
                    );
                });
            oObjectModel.setProperty("/activeTab", "summary");
            oObjectModel.setProperty("/summarySubTab", "workflow");
            oObjectModel.setProperty("/attachments", []);
            oObjectModel.setProperty("/changeHistory", []);
            oObjectModel.setProperty("/editable", false);
            oObjectModel.setProperty(
                "/selectedReviewerUpi",
                ""
            );

            oObjectModel.setProperty(
                "/selectedReviewerName",
                ""
            );

            oObjectModel.setProperty(
                "/reviewerSuggestions",
                []
            );

            var oWorklistView = this.getView().getParent() && this.getView().getParent().getPages
                ? this.getView().getParent().getPages().find(function (oPage) {
                    return oPage.getViewName && oPage.getViewName().endsWith(".Worklist");
                })
                : null;
            var oWorklistModel = (oWorklistView && oWorklistView.getModel("worklist")) ||
                this.getOwnerComponent().getModel("worklist");
            var oSelected = oWorklistModel && oWorklistModel.getProperty("/selectedInspection");

            if (oSelected && (
                String(oSelected.inspectionId) === sInspectionId ||
                String(oSelected.inspectionNumber) === sInspectionId
            )) {
                oObjectModel.setData(Object.assign({}, oObjectModel.getData(), oSelected));
            }

            var vParamId = /^\d+$/.test(sInspectionId)
                ? sInspectionId
                : (oSelected && oSelected.inspectionId ? String(oSelected.inspectionId) : "");
            if (
                vParamId &&
                /^\d+$/.test(String(vParamId))
            ) {
                this._sCurrentInspectionId =
                    String(vParamId);
            }

            if (vParamId) {
                this._loadSummaryList(vParamId);
                this._loadInspectionChangeHistory(vParamId);
                this.loadAttachments(vParamId);
            }

            var oODataModel = this.getOwnerComponent().getModel();
            if (oODataModel && /^\d+$/.test(sInspectionId)) {
                oObjectModel.setProperty("/busy", true);
                oODataModel.read(
                    "/Cp7Rt3Nk8Xv2Ls5F(" +
                    sInspectionId +
                    ")",
                    {
                        urlParameters: {
                            "$expand":
                                "Zd8Kq3Mv7Xp2Ls9R"
                        },

                        success: function (oFresh) {
                            oObjectModel.setProperty("/busy", false);
                            if (oFresh) {
                                console.log("Fetched inspection details:", oFresh);
                                var oCurrent = oObjectModel.getData() || {};
                                var oCoordinatorNavigation =
                                    oFresh.Zd8Kq3Mv7Xp2Ls9R;

                                var aCoordinatorRows = [];

                                if (
                                    oCoordinatorNavigation &&
                                    Array.isArray(
                                        oCoordinatorNavigation.results
                                    )
                                ) {
                                    aCoordinatorRows =
                                        oCoordinatorNavigation.results;
                                }

                                var aCoordinatorNames =
                                    aCoordinatorRows
                                        .map(function (oCoordinator) {
                                            return String(
                                                oCoordinator.STAFFNAME ||
                                                oCoordinator.COORDINATOR_NAME ||
                                                oCoordinator.CORDN ||
                                                oCoordinator.NAME ||
                                                ""
                                            ).trim();
                                        })
                                        .filter(function (sName) {
                                            return Boolean(sName);
                                        });

                                var sCoordinatorNames =
                                    aCoordinatorNames.join(", ");

                                console.log(
                                    "INSPECTION COORDINATORS",
                                    {
                                        navigation:
                                            oCoordinatorNavigation,

                                        rows:
                                            aCoordinatorRows,

                                        names:
                                            aCoordinatorNames,

                                        displayValue:
                                            sCoordinatorNames
                                    }
                                );
                                var nAssignedType =
                                    oFresh.ASNTY === null ||
                                        oFresh.ASNTY === undefined
                                        ? null
                                        : Number(oFresh.ASNTY);

                                /*
                                * API contract:
                                * 1 = HSD assignment
                                * 0 = HSFP assignment
                                */
                                var bHsfpAssignment =
                                    nAssignedType === 0;

                                var sHsdInspectorUpi =
                                    String(
                                        oFresh.HSD_STAFFUPI ||
                                        oFresh.SDUPI ||
                                        ""
                                    ).trim();

                                var sHsfpInspectorUpi =
                                    String(
                                        oFresh.HSFP_STAFFUPI ||
                                        oFresh.SFUPI ||
                                        ""
                                    ).trim();

                                var sHsdInspectorName =
                                    String(
                                        oFresh.HSD_STAFFNAME ||
                                        sHsdInspectorUpi ||
                                        ""
                                    ).trim();

                                var sHsfpInspectorName =
                                    String(
                                        oFresh.HSFP_STAFFNAME ||
                                        sHsfpInspectorUpi ||
                                        ""
                                    ).trim();

                                var sAssignedTypeText =
                                    nAssignedType === 1
                                        ? "HSD Inspector"
                                        : (
                                            nAssignedType === 0
                                                ? "HSFP Inspector"
                                                : ""
                                        );
                                var sHsdInspectorLabel =
                                    bHsfpAssignment
                                        ? "Additional HSD Inspector"
                                        : "Assigned HSD Inspector";

                                /*
                                * Reviewer returned by the Inspection Detail API.
                                */
                                var sReviewerUpi =
                                    String(
                                        oFresh.REVID ||
                                        oFresh.REVUPI ||
                                        oCurrent.reviewer ||
                                        ""
                                    ).trim();

                                var sReviewerName =
                                    String(
                                        oFresh.REVIEWER_NAME ||
                                        oFresh.REVNM ||
                                        oFresh.REVIEWER ||
                                        oCurrent.reviewerName ||
                                        sReviewerUpi
                                    ).trim();

                                var nBackendInspectionId =
                                    Number(oFresh.INSID);
                                var sHsdInspectorLabel =
                                    bHsfpAssignment
                                        ? "Additional HSD Inspector"
                                        : "Assigned HSD Inspector";

                                var nBackendInspectionId =
                                    Number(oFresh.INSID);

                                if (
                                    Number.isInteger(nBackendInspectionId) &&
                                    nBackendInspectionId > 0
                                ) {
                                    this._sCurrentInspectionId =
                                        String(nBackendInspectionId);
                                }
                                var sReviewerUpi = String(
                                    oFresh.REVID ||
                                    oFresh.REVUPI ||
                                    oCurrent.reviewer ||
                                    ""
                                ).trim();

                                var sReviewerName = String(
                                    oFresh.REVIEWER_NAME ||
                                    oFresh.REVNM ||
                                    oFresh.REVIEWER ||
                                    oCurrent.reviewerName ||
                                    sReviewerUpi
                                ).trim();

                                oObjectModel.setData(Object.assign({}, oCurrent, {
                                    sourceSubToggle:
                                        oCurrent.sourceSubToggle || "",
                                    inspectionId: Number(oFresh.INSID),
                                    inspectionNumber: oFresh.INSNM || String(oFresh.INSID || ""),
                                    status: oFresh.INS_STATUS || "",
                                    statusCode: oFresh.STATS,
                                    inspectionType: oFresh.INS_TYPE || "",
                                    inspectionTypeCode:
                                        oFresh.INSTY !== null &&
                                            oFresh.INSTY !== undefined
                                            ? String(oFresh.INSTY)
                                            : String(
                                                oCurrent.inspectionTypeCode || ""
                                            ),

                                    // facilitySubTypeCode:
                                    //     oFresh.FASTY !== null &&
                                    //         oFresh.FASTY !== undefined
                                    //         ? String(oFresh.FASTY)
                                    //         : String(
                                    //             oCurrent.facilitySubTypeCode || ""
                                    //         ),

                                    buildingId:
                                        oFresh.BULID !== null &&
                                            oFresh.BULID !== undefined
                                            ? String(oFresh.BULID)
                                            : String(
                                                oCurrent.buildingId || ""
                                            ),
                                    facilitySubTypeCode: oFresh.FASTY,
                                    facilitySubTypeName: oFresh.FAC_SUB || "",

                                    createdDate:
                                        this._formatObjectDate(
                                            oFresh.CCRDT ||
                                            oCurrent.createdDate
                                        ),

                                    createdTime:
                                        this._formatObjectTime(
                                            oFresh.CCRTM ||
                                            oCurrent.createdTime
                                        ),
                                    createdBy: oFresh.CCRBY || oCurrent.createdBy || "",
                                    coordinator: sCoordinatorNames || oCurrent.coordinator || "",
                                    missionCode: oFresh.MCODE || oCurrent.missionCode || "",
                                    comments: oFresh.INCOM || oCurrent.comments || "",
                                    editRequestComment:
                                        oFresh.ERCOM !== null &&
                                            oFresh.ERCOM !== undefined
                                            ? String(oFresh.ERCOM).trim()
                                            : "",
                                    objectives: oFresh.INOBJ || oCurrent.objectives || "",

                                    // buildingId: oFresh.BULID,
                                    buildingCode: oFresh.BULCD || "",
                                    buildingName: oFresh.BDESC || oCurrent.buildingName || "",
                                    buildingOccupancy: oFresh.BLOCU !== null && oFresh.BLOCU !== undefined ? oFresh.BLOCU : "",
                                    area: oFresh.BLGRS !== null && oFresh.BLGRS !== undefined ? oFresh.BLGRS : "",
                                    floor: oFresh.BLFLR !== null && oFresh.BLFLR !== undefined ? oFresh.BLFLR : "",
                                    region: oFresh.RGNCD || "",
                                    regionId: oFresh.REGID,
                                    country: oFresh.COUNTRY || "",
                                    countryId: oFresh.CCOID,
                                    city: oFresh.BLCTY || "",

                                    assignedTypeCode:
                                        nAssignedType,

                                    assignedType:
                                        sAssignedTypeText,

                                    isHsfpAssignment:
                                        bHsfpAssignment,

                                    hsdInspectorLabel:
                                        sHsdInspectorLabel,

                                    hsdInspectorUpi:
                                        sHsdInspectorUpi,

                                    hsdInspectorName:
                                        sHsdInspectorName,

                                    hsdInspectorEmail:
                                        oFresh.HSD_STAFFEMAIL || "",

                                    hsdInspectorJobTitle:
                                        oFresh.HSD_JOBTI || "",

                                    hsfpInspectorUpi:
                                        sHsfpInspectorUpi,

                                    hsfpInspectorName:
                                        sHsfpInspectorName,

                                    hsfpInspectorEmail:
                                        oFresh.HSFP_STAFFEMAIL || "",

                                    hsfpInspectorJobTitle:
                                        oFresh.HSFP_JOBTI || "",

                                    /*
                                    * Keep these properties because AuthorizationMixin
                                    * uses sdupi and sfupi.
                                    */
                                    sdupi:
                                        sHsdInspectorUpi,

                                    sfupi:
                                        sHsfpInspectorUpi,
                                    reviewer:
                                        sReviewerUpi,

                                    reviewerName:
                                        sReviewerName,

                                    selectedReviewerUpi:
                                        sReviewerUpi,

                                    selectedReviewerName:
                                        sReviewerName,
                                    unit:
                                        oFresh.HSD_STAFFUNIT ||
                                        oFresh.HSFP_STAFFUNIT ||
                                        oCurrent.unit ||
                                        "",

                                    dutyStation:
                                        oFresh.HSD_DUTYSTATION ||
                                        oFresh.HSFP_DUTYSTATION ||
                                        oCurrent.dutyStation ||
                                        "",

                                    vp:
                                        oFresh.HSD_STAFFVP ||
                                        oFresh.HSFP_STAFFVP ||
                                        oCurrent.vp ||
                                        "",
                                    staffVP: oFresh.HSD_STAFFVP || oFresh.HSFP_STAFFVP || "",

                                    // inspectionDate: this._formatObjectDate(
                                    //     oFresh.INSDT ||
                                    //     oCurrent.inspectionDate
                                    // ),
                                    // dueDate: this._formatObjectDate(
                                    //     oFresh.DUEDT ||
                                    //     oCurrent.dueDate
                                    // ),
                                    /*
                                    * Display properties used by the header
                                    * and any read-only display fields.
                                    */
                                    inspectionDate:
                                        this._formatDateOnlyDisplay(
                                            oFresh.INSDT
                                        ),

                                    dueDate:
                                        this._formatDateOnlyDisplay(
                                            oFresh.DUEDT
                                        ),

                                    /*
                                     * ISO properties used by the DatePickers
                                     * and update payload.
                                     */
                                    inspectionDateIso:
                                        this._normalizeDateOnly(
                                            oFresh.INSDT
                                        ),

                                    dueDateIso:
                                        this._normalizeDateOnly(
                                            oFresh.DUEDT
                                        ),
                                    calendarYear: oFresh.CYEAR !== null && oFresh.CYEAR !== undefined ? String(oFresh.CYEAR) : "",
                                    fiscalYear: oFresh.FYEAR !== null && oFresh.FYEAR !== undefined ? String(oFresh.FYEAR) : "",
                                    inspector:
                                        bHsfpAssignment
                                            ? (
                                                sHsfpInspectorName &&
                                                    sHsdInspectorName
                                                    ? (
                                                        sHsfpInspectorName +
                                                        " / " +
                                                        sHsdInspectorName
                                                    )
                                                    : (
                                                        sHsfpInspectorName ||
                                                        sHsdInspectorName
                                                    )
                                            )
                                            : sHsdInspectorName
                                }));

                                var sAssignedReviewerUpi =
                                    oObjectModel.getProperty(
                                        "/reviewer"
                                    );

                                if (sAssignedReviewerUpi) {
                                    this._resolveReviewerName(
                                        sAssignedReviewerUpi
                                    ).catch(function (oError) {
                                        console.error(
                                            "Unable to resolve Reviewer name:",
                                            oError
                                        );
                                    });
                                }

                                this._oOriginalInspectionDetails =
                                    JSON.parse(
                                        JSON.stringify(
                                            oObjectModel.getData()
                                        )
                                    );

                                /*
                                * The inspection-specific Coordinator composition
                                * is currently empty. Load the configured Coordinator
                                * list when no Coordinator was returned by the
                                * inspection detail expansion.
                                */
                                if (!sCoordinatorNames) {
                                    this._loadCoordinatorDisplay()
                                        .catch(function () {
                                            /*
                                            * The helper has already populated the
                                            * BFRD fallback and logged the API error.
                                            */
                                        });
                                }
                                /*
                                * Load decrypted employee fields using the assigned
                                * Inspector UPI returned by the inspection detail API.
                                */
                                var sAssignedEmployeeUpi =
                                    bHsfpAssignment
                                        ? sHsfpInspectorUpi
                                        : sHsdInspectorUpi;

                                this._loadEmployeeData(
                                    sAssignedEmployeeUpi
                                ).catch(function () {
                                    // Error is logged inside _loadEmployeeData().
                                });


                                console.log(
                                    "OBJECT AUTHORIZATION CONTEXT",
                                    {
                                        inspectionId:
                                            oObjectModel.getProperty(
                                                "/inspectionId"
                                            ),

                                        sourceSubToggle:
                                            oObjectModel.getProperty(
                                                "/sourceSubToggle"
                                            ),

                                        status:
                                            oObjectModel.getProperty(
                                                "/status"
                                            ),

                                        statusCode:
                                            oObjectModel.getProperty(
                                                "/statusCode"
                                            ),

                                        reviewer:
                                            oObjectModel.getProperty(
                                                "/reviewer"
                                            )
                                    }
                                );

                                var oAuthInspection = oObjectModel.getData();

                                // Use the actual inspection-specific Coordinator rows
                                // returned by the expanded Inspection Details API.
                                this.applyInspectionAuthorization(
                                    oObjectModel,
                                    oAuthInspection,
                                    aCoordinatorRows
                                );

                                if (!vParamId && oFresh.INSID) {
                                    this._loadSummaryList(String(oFresh.INSID));
                                    this._loadInspectionChangeHistory(String(oFresh.INSID));
                                    this.loadAttachments(String(oFresh.INSID));
                                }
                            }
                        }.bind(this),
                        error: function () {
                            oObjectModel.setProperty("/busy", false);
                        }
                    }
                );
            }

            // var oODataModel = this.getOwnerComponent().getModel();
            // if (oODataModel) {
            //     this._loadReviewers();
            // }
        },



        onExportSummaryToExcel: function () {
            var oModel = this.getView().getModel("object");

            var aSummary =
                oModel.getProperty("/filteredSummaryList") || [];

            if (!aSummary.length) {
                sap.m.MessageToast.show(
                    "No summary records available to export."
                );
                return;
            }

            var aColumns = [
                {
                    label: "Section Updated",
                    property: "tabUpdatedDisplay",
                    type: "string"
                },
                {
                    label: "Updated On",
                    property: "updatedOnDisplay",
                    type: "string"
                },
                {
                    label: "Updated By",
                    property: "CRTBY",
                    type: "string"
                },
                {
                    label: "Notes",
                    property: "NOTNN",
                    type: "string"
                },
                {
                    label: "Updated Details",
                    property: "UPDDT",
                    type: "string"
                }
            ];

            var oSpreadsheet = new Spreadsheet({
                workbook: {
                    columns: aColumns
                },
                dataSource: aSummary,
                fileName: "Inspection_Summary.xlsx"
            });

            oSpreadsheet.build()
                .finally(function () {
                    oSpreadsheet.destroy();
                });
        },

        onOpenObjectBuildingValueHelp: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var bCanEdit = Boolean(
                oObjectModel.getProperty(
                    "/authorization/capabilities/editDetails"
                )
            );

            if (!bCanEdit) {
                return;
            }

            if (!this._oObjectBuildingDialog) {
                this._oObjectBuildingDialog =
                    new SelectDialog({
                        title: "Building",

                        noDataText:
                            "No buildings found",

                        growing: true,

                        growingThreshold: 30,

                        search:
                            this
                                .onObjectBuildingSearch
                                .bind(this),

                        liveChange:
                            this
                                .onObjectBuildingSearch
                                .bind(this),

                        confirm:
                            this
                                .onObjectBuildingConfirm
                                .bind(this),

                        cancel:
                            this
                                ._clearObjectBuildingFilter
                                .bind(this),

                        items: {
                            path:
                                "object>/buildings",

                            templateShareable:
                                false,

                            template: new StandardListItem({
                                title: "{object>code}",
                                description: "{object>name}",
                                info: "{object>city}"
                            })
                        }
                    });

                this._oObjectBuildingDialog.addStyleClass("centeredSelectDialogTitle");

                this._oObjectBuildingDialog.setModel(
                    oObjectModel,
                    "object"
                );

                this.getView().addDependent(
                    this._oObjectBuildingDialog
                );
            }

            this._loadObjectBuildingMaster()
                .then(function () {
                    this._oObjectBuildingDialog.open();
                }.bind(this))
                .catch(function () {
                    MessageBox.error(
                        "Unable to load Building Master data."
                    );
                });
        },

        onObjectBuildingSearch: function (oEvent) {
            var sValue = String(
                oEvent.getParameter("value") || ""
            ).trim();

            var oBinding =
                oEvent.getSource().getBinding(
                    "items"
                );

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
                            "code",
                            FilterOperator.Contains,
                            sValue
                        ),

                        new Filter(
                            "name",
                            FilterOperator.Contains,
                            sValue
                        ),

                        new Filter(
                            "city",
                            FilterOperator.Contains,
                            sValue
                        ),

                        new Filter(
                            "country",
                            FilterOperator.Contains,
                            sValue
                        )
                    ],

                    and: false
                })
            ]);
        },

        onObjectBuildingConfirm: function (oEvent) {
            var oSelectedItem =
                oEvent.getParameter(
                    "selectedItem"
                );

            if (!oSelectedItem) {
                return;
            }

            var oContext =
                oSelectedItem.getBindingContext(
                    "object"
                );

            if (!oContext) {
                return;
            }

            var oBuilding =
                oContext.getObject();

            var oObjectModel =
                this.getView().getModel("object");

            // Check whether the selected building has changed.
            var bBuildingChanged =
                String(oObjectModel.getProperty("/buildingId")) !==
                String(oBuilding.id);

            // Clear the previously selected HSFP inspector when building changes.
            if (bBuildingChanged) {

                oObjectModel.setProperty("/hsfpInspectorName", "");
                oObjectModel.setProperty("/hsfpInspectorUpi", "");
                oObjectModel.setProperty("/hsfpInspectorEmail", "");
                oObjectModel.setProperty("/hsfpInspectorJobTitle", "");

                // Backend HSFP UPI
                oObjectModel.setProperty("/sfupi", "");

                // Clear common staff details only for HSFP assignments.
                if (Number(oObjectModel.getProperty("/assignedTypeCode")) === 0) {

                    oObjectModel.setProperty("/staffEmail", "");
                    oObjectModel.setProperty("/inspectorJobTitle", "");
                    oObjectModel.setProperty("/inspectorName", "");

                    oObjectModel.setProperty("/dutyStation", "");
                    oObjectModel.setProperty("/vp", "");
                    oObjectModel.setProperty("/unit", "");

                    oObjectModel.setProperty("/employeeData", null);

                    // Invalidate pending employee-data responses.
                    this._iEmployeeRequestId =
                        (this._iEmployeeRequestId || 0) + 1;
                }

                // Invalidate pending HSFP selection requests.
                this._iObjectHsfpRequestId =
                    (this._iObjectHsfpRequestId || 0) + 1;

                oObjectModel.setProperty("/objectHsfpInspectors", []);
            }

            oObjectModel.setProperty(
                "/buildingId",
                oBuilding.id
            );

            oObjectModel.setProperty(
                "/buildingCode",
                oBuilding.code
            );

            oObjectModel.setProperty(
                "/buildingName",
                oBuilding.name
            );

            oObjectModel.setProperty(
                "/region",
                oBuilding.region
            );

            oObjectModel.setProperty(
                "/regionId",
                oBuilding.regionId
            );

            oObjectModel.setProperty(
                "/country",
                oBuilding.country
            );

            oObjectModel.setProperty(
                "/countryId",
                oBuilding.countryId
            );

            oObjectModel.setProperty(
                "/city",
                oBuilding.city
            );

            oObjectModel.setProperty(
                "/floor",
                oBuilding.floor
            );

            oObjectModel.setProperty(
                "/area",
                oBuilding.area
            );

            oObjectModel.setProperty(
                "/buildingOccupancy",
                oBuilding.occupancy
            );
            oObjectModel.setProperty(
                "/validation/buildingCodeState",
                "None"
            );

            oObjectModel.setProperty(
                "/validation/buildingCodeText",
                ""
            );

            this._clearObjectBuildingFilter();
        },

        _clearObjectBuildingFilter: function () {
            if (!this._oObjectBuildingDialog) {
                return;
            }

            var oBinding =
                this._oObjectBuildingDialog.getBinding(
                    "items"
                );

            if (oBinding) {
                oBinding.filter([]);
            }
        },

        onObjectAssignmentTypeChange: function (oEvent) {
            var oModel = this.getView().getModel("object");



            if (!oModel.getProperty("/authorization/capabilities/editDetails")) {
                oEvent.getSource().setSelectedIndex(
                    Number(oModel.getProperty("/assignedTypeCode")) === 1 ? 0 : 1
                );
                return;
            }

            var iIndex = oEvent.getParameter("selectedIndex");

            // HSD = 1, HSFP = 0
            var iType = iIndex === 0 ? 1 : 0;

            oModel.setProperty("/assignedTypeCode", iType);

            oModel.setProperty(
                "/assignedType",
                iType === 1 ? "HSD Inspector" : "HSFP Inspector"
            );

            oModel.setProperty(
                "/isHsfpAssignment",
                iType === 0
            );

            oModel.setProperty(
                "/hsdInspectorLabel",
                iType === 0
                    ? "Additional HSD Inspector"
                    : "Assigned HSD Inspector"
            );
        },

        onObjectHsfpInspectorValueHelp: function () {
            var oModel = this.getView().getModel("object");
            var vCountryId = oModel.getProperty("/countryId");

            if (
                vCountryId === null ||
                vCountryId === undefined ||
                vCountryId === "" ||
                !Number.isInteger(Number(vCountryId)) ||
                Number(vCountryId) <= 0
            ) {
                MessageBox.warning("Please select a valid Building Code first.");
                return;
            }

            var iRequestId = (this._iObjectHsfpRequestId || 0) + 1;
            this._iObjectHsfpRequestId = iRequestId;

            this.getOwnerComponent().getModel().read(
                "/Zf4Hy8Wr1Nc6Mj3B",
                {
                    filters: [
                        new Filter(
                            "CCOID",
                            FilterOperator.EQ,
                            Number(vCountryId)
                        )
                    ],

                    success: function (oResponse) {
                        if (
                            iRequestId !== this._iObjectHsfpRequestId ||
                            String(oModel.getProperty("/countryId")) !==
                            String(vCountryId)
                        ) {
                            return;
                        }

                        var aInspectors = (oResponse.results || []).map(
                            function (oItem) {
                                console.log("HSFP Inspector:", oItem);
                                return {
                                    upi: oItem.STAFFUPI || "",
                                    name: oItem.STAFFNAME || "",
                                    email: oItem.STAFFEMAIL || "",
                                    jobTitle: oItem.JOBTI || "",
                                    dutyStation: oItem.DUTYSTATION || "",
                                    vp: oItem.STAFFVP || "",
                                    unit: oItem.STAFFUNIT || ""
                                };
                            }
                        );

                        oModel.setProperty(
                            "/objectHsfpInspectors",
                            aInspectors
                        );

                        var oDialog = new SelectDialog({
                            title: "HSFP Inspector",

                            items: {
                                path: "object>/objectHsfpInspectors",
                                template: new StandardListItem({
                                    title: "{object>name}",
                                    info: "{object>upi}"
                                })
                            },

                            confirm: function (oEvent) {
                                var oItem = oEvent.getParameter("selectedItem");

                                if (!oItem) {
                                    return;
                                }

                                if (
                                    String(oModel.getProperty("/countryId")) !==
                                    String(vCountryId)
                                ) {
                                    return;
                                }

                                var oInspector = oItem
                                    .getBindingContext("object")
                                    .getObject();

                                oModel.setProperty(
                                    "/hsfpInspectorName",
                                    oInspector.name
                                );

                                oModel.setProperty(
                                    "/hsfpInspectorUpi",
                                    oInspector.upi
                                );

                                oModel.setProperty(
                                    "/sfupi",
                                    oInspector.upi
                                );

                                oModel.setProperty(
                                    "/hsfpInspectorEmail",
                                    oInspector.email
                                );

                                oModel.setProperty(
                                    "/hsfpInspectorJobTitle",
                                    oInspector.jobTitle
                                );

                                // Fetch complete employee details for selected HSFP Inspector.
                                this._loadEmployeeData(oInspector.upi).catch(function (oError) {
                                    console.error(
                                        "Unable to load HSFP employee details:",
                                        oError
                                    );
                                });

                                oModel.setProperty(
                                    "/staffEmail",
                                    oInspector.email
                                );

                                oModel.setProperty(
                                    "/inspectorJobTitle",
                                    oInspector.jobTitle
                                );

                            }.bind(this)
                        });
                        oDialog.addStyleClass("centeredSelectDialogTitle");

                        this.getView().addDependent(oDialog);

                        oDialog.attachConfirm(function () {
                            oDialog.destroy();
                        });

                        oDialog.attachCancel(function () {
                            oDialog.destroy();
                        });

                        oDialog.open();

                    }.bind(this),

                    error: function (oError) {
                        if (iRequestId !== this._iObjectHsfpRequestId) {
                            return;
                        }

                        console.error("HSFP Inspector API failed:", oError);
                        MessageBox.error("Unable to load HSFP Inspectors.");
                    }.bind(this)
                }
            );
        },

        onObjectHsdInspectorValueHelp: function () {
            var oModel = this.getView().getModel("object");

            this.getOwnerComponent().getModel().read(
                "/Ad7Qm2Xv8Lp5Ks9T",
                {
                    success: function (oResponse) {
                        var aInspectors = (oResponse.results || []).map(
                            function (oItem) {
                                return {
                                    upi: oItem.STAFFUPI || "",
                                    name: oItem.STAFFNAME || "",
                                    email: oItem.STAFFEMAIL || "",
                                    jobTitle: oItem.JOBTI || "",
                                    dutyStation: oItem.DUTYSTATION || "",
                                    vp: oItem.STAFFVP || "",
                                    unit: oItem.STAFFUNIT || ""
                                };
                            }
                        );

                        oModel.setProperty(
                            "/objectHsdInspectors",
                            aInspectors
                        );

                        var oDialog = new SelectDialog({
                            title: "HSD Inspector",

                            searchPlaceholder: "Search",

                            items: {
                                path: "object>/objectHsdInspectors",
                                template: new StandardListItem({
                                    title: "{object>name}",
                                    info: "{object>upi}"
                                })
                            },

                            confirm: function (oEvent) {
                                var oItem = oEvent.getParameter("selectedItem");

                                if (!oItem) {
                                    return;
                                }

                                var oInspector = oItem
                                    .getBindingContext("object")
                                    .getObject();

                                // HSD Inspector
                                oModel.setProperty(
                                    "/hsdInspectorName",
                                    oInspector.name
                                );

                                oModel.setProperty(
                                    "/hsdInspectorUpi",
                                    oInspector.upi
                                );

                                // Backend SDUPI
                                oModel.setProperty(
                                    "/sdupi",
                                    oInspector.upi
                                );

                                // Only update common staff details for primary HSD assignment.
                                // Additional HSD must not overwrite the primary HSFP details.
                                if (Number(oModel.getProperty("/assignedTypeCode")) === 1) {

                                    // Staff details
                                    oModel.setProperty(
                                        "/staffEmail",
                                        oInspector.email
                                    );

                                    oModel.setProperty(
                                        "/inspectorJobTitle",
                                        oInspector.jobTitle
                                    );
                                    this._loadEmployeeData(oInspector.upi).catch(function (oError) {
                                        console.error(
                                            "Unable to load HSD employee details:",
                                            oError
                                        );
                                    });
                                }

                                // HSD-specific details
                                oModel.setProperty(
                                    "/hsdInspectorEmail",
                                    oInspector.email
                                );

                                oModel.setProperty(
                                    "/hsdInspectorJobTitle",
                                    oInspector.jobTitle
                                );
                            }.bind(this)
                        });
                        oDialog.addStyleClass("centeredSelectDialogTitle");

                        this.getView().addDependent(oDialog);

                        oDialog.attachConfirm(function () {
                            oDialog.destroy();
                        });

                        oDialog.attachCancel(function () {
                            oDialog.destroy();
                        });
                        oDialog.open();

                    }.bind(this),

                    error: function (oError) {
                        console.error(
                            "HSD Inspector API failed:",
                            oError
                        );

                        MessageBox.error(
                            "Unable to load HSD Inspectors."
                        );
                    }
                }
            );
        },

        _loadObjectMasterDropdowns: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var oODataModel =
                this.getOwnerComponent().getModel();

            if (!oObjectModel || !oODataModel) {
                return Promise.reject(
                    new Error(
                        "Object model or OData model is unavailable."
                    )
                );
            }

            if (
                oObjectModel.getProperty(
                    "/masterDataLoaded"
                )
            ) {
                return Promise.resolve();
            }

            oObjectModel.setProperty(
                "/masterDataLoading",
                true
            );

            return new Promise(function (
                resolve,
                reject
            ) {
                oODataModel.read(
                    "/K7mP2xN9Qd4Lw8Rs",
                    {
                        success: function (oData) {
                            var aResults =
                                (
                                    oData &&
                                    oData.results
                                ) || [];

                            var aActive =
                                aResults
                                    .filter(function (
                                        oItem
                                    ) {
                                        return Number(
                                            oItem.ISACT
                                        ) === 0;
                                    })
                                    .sort(function (
                                        oFirst,
                                        oSecond
                                    ) {
                                        return (
                                            Number(
                                                oFirst.COLID || 0
                                            ) -
                                            Number(
                                                oSecond.COLID || 0
                                            )
                                        );
                                    });

                            var mByType = {};

                            aActive.forEach(function (
                                oItem
                            ) {
                                var sType =
                                    oItem.DDTYP;

                                if (!sType) {
                                    return;
                                }

                                if (!mByType[sType]) {
                                    mByType[sType] = [];
                                }

                                mByType[sType].push({
                                    key:
                                        String(
                                            oItem.DDUID
                                        ),

                                    id:
                                        Number(
                                            oItem.DDUID
                                        ),

                                    text:
                                        oItem.DDVAL || "",

                                    type:
                                        sType
                                });
                            });

                            oObjectModel.setProperty(
                                "/inspectionTypes",
                                mByType.INS_TYPE || []
                            );

                            oObjectModel.setProperty(
                                "/facilitiesSubTypes",
                                mByType.FACILITIES_SUBTYPE ||
                                []
                            );

                            oObjectModel.setProperty(
                                "/masterDataLoaded",
                                true
                            );

                            oObjectModel.setProperty(
                                "/masterDataLoading",
                                false
                            );

                            console.log(
                                "OBJECT MASTER DATA LOADED",
                                {
                                    inspectionTypes:
                                        oObjectModel.getProperty(
                                            "/inspectionTypes"
                                        ),

                                    facilitiesSubTypes:
                                        oObjectModel.getProperty(
                                            "/facilitiesSubTypes"
                                        )
                                }
                            );

                            resolve();
                        },

                        error: function (oError) {
                            oObjectModel.setProperty(
                                "/masterDataLoading",
                                false
                            );

                            console.error(
                                "Failed to load Object master dropdowns:",
                                oError
                            );

                            reject(oError);
                        }
                    }
                );
            });
        },

        _loadObjectBuildingMaster: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var oODataModel =
                this.getOwnerComponent().getModel();

            if (!oObjectModel || !oODataModel) {
                return Promise.reject(
                    new Error(
                        "Object model or OData model is unavailable."
                    )
                );
            }

            if (
                oObjectModel.getProperty(
                    "/buildingMasterLoaded"
                )
            ) {
                return Promise.resolve(
                    oObjectModel.getProperty(
                        "/buildings"
                    ) || []
                );
            }

            oObjectModel.setProperty(
                "/buildingMasterLoading",
                true
            );

            return new Promise(function (
                resolve,
                reject
            ) {
                oODataModel.read(
                    "/zXqW4bEf7Rp2LsKd",
                    {
                        success: function (oData) {
                            var aBuildings =
                                (
                                    (
                                        oData &&
                                        oData.results
                                    ) || []
                                )
                                    .filter(function (
                                        oBuilding
                                    ) {
                                        return (
                                            oBuilding.ISACT ===
                                            undefined ||
                                            oBuilding.ISACT ===
                                            null ||
                                            Number(
                                                oBuilding.ISACT
                                            ) === 0
                                        );
                                    })
                                    .map(function (
                                        oBuilding
                                    ) {
                                        return {
                                            id:
                                                oBuilding.BULID,

                                            code:
                                                oBuilding.BULCD ||
                                                "",

                                            name:
                                                oBuilding.BDESC ||
                                                "",

                                            region:
                                                oBuilding.RGNCD ||
                                                oBuilding.REGON ||
                                                "",

                                            regionId:
                                                oBuilding.REGID,

                                            country:
                                                oBuilding.COUNTRY ||
                                                oBuilding.COCIY ||
                                                "",

                                            countryId:
                                                oBuilding.CCOID,

                                            city:
                                                oBuilding.BLCTY ||
                                                "",

                                            floor:
                                                oBuilding.BLFLR,

                                            area:
                                                oBuilding.BLGRS,

                                            occupancy:
                                                oBuilding.BLOCU
                                        };
                                    });

                            oObjectModel.setProperty(
                                "/buildings",
                                aBuildings
                            );

                            oObjectModel.setProperty(
                                "/buildingSuggestions",
                                aBuildings.slice(0, 30)
                            );

                            oObjectModel.setProperty(
                                "/buildingMasterLoaded",
                                true
                            );

                            oObjectModel.setProperty(
                                "/buildingMasterLoading",
                                false
                            );

                            console.log(
                                "OBJECT BUILDING MASTER LOADED",
                                aBuildings
                            );

                            resolve(aBuildings);
                        },

                        error: function (oError) {
                            oObjectModel.setProperty(
                                "/buildingMasterLoading",
                                false
                            );

                            console.error(
                                "Building Master API failed:",
                                oError
                            );

                            reject(oError);
                        }
                    }
                );
            });
        },

        _formatObjectDate: function (vDate) {
            if (!vDate) {
                return "";
            }

            var oDate;

            if (vDate instanceof Date) {
                oDate = vDate;
            } else {
                var sValue =
                    String(vDate).trim();

                /*
                * Handle OData V2 /Date(...)/ values.
                */
                var aODataMatch =
                    sValue.match(
                        /\/Date\((-?\d+)\)\//
                    );

                if (aODataMatch) {
                    oDate = new Date(
                        Number(aODataMatch[1])
                    );
                } else {
                    oDate = new Date(sValue);
                }
            }

            if (
                !(oDate instanceof Date) ||
                isNaN(oDate.getTime())
            ) {
                return "";
            }

            var sMonth =
                String(
                    oDate.getMonth() + 1
                ).padStart(2, "0");

            var sDay =
                String(
                    oDate.getDate()
                ).padStart(2, "0");

            var sYear =
                String(
                    oDate.getFullYear()
                );

            return (
                sMonth +
                "/" +
                sDay +
                "/" +
                sYear
            );
        },

        _formatObjectDateIso: function (vDate) {
            if (!vDate) {
                return "";
            }

            var oDate;

            if (vDate instanceof Date) {
                oDate = vDate;
            } else {
                var sValue =
                    String(vDate).trim();

                /*
                * Already yyyy-MM-dd.
                */
                if (/^\d{4}-\d{2}-\d{2}$/.test(sValue)) {
                    return sValue;
                }

                /*
                * Convert MM/dd/yyyy.
                */
                var aDisplayMatch =
                    sValue.match(
                        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
                    );

                if (aDisplayMatch) {
                    return (
                        aDisplayMatch[3] +
                        "-" +
                        aDisplayMatch[1].padStart(
                            2,
                            "0"
                        ) +
                        "-" +
                        aDisplayMatch[2].padStart(
                            2,
                            "0"
                        )
                    );
                }

                /*
                * Handle OData V2 /Date(...)/.
                */
                var aODataMatch =
                    sValue.match(
                        /\/Date\((-?\d+)\)\//
                    );

                if (aODataMatch) {
                    oDate = new Date(
                        Number(aODataMatch[1])
                    );
                } else {
                    oDate = new Date(sValue);
                }
            }

            if (
                !(oDate instanceof Date) ||
                isNaN(oDate.getTime())
            ) {
                return "";
            }

            return [
                oDate.getFullYear(),
                String(
                    oDate.getMonth() + 1
                ).padStart(2, "0"),
                String(
                    oDate.getDate()
                ).padStart(2, "0")
            ].join("-");
        },

        _formatObjectTime: function (vTime) {
            if (
                vTime === null ||
                vTime === undefined ||
                vTime === ""
            ) {
                return "";
            }

            /*
            * OData V2 Edm.Time commonly returns:
            *
            * {
            *     __edmType: "Edm.Time",
            *     ms: 46020000
            * }
            */
            if (
                typeof vTime === "object" &&
                vTime.ms !== undefined
            ) {
                var nMilliseconds =
                    Number(vTime.ms);

                if (isNaN(nMilliseconds)) {
                    return "";
                }

                var nTotalSeconds =
                    Math.floor(
                        nMilliseconds / 1000
                    );

                var nHours =
                    Math.floor(
                        nTotalSeconds / 3600
                    );

                var nMinutes =
                    Math.floor(
                        (
                            nTotalSeconds % 3600
                        ) / 60
                    );

                var nSeconds =
                    nTotalSeconds % 60;

                return [
                    String(nHours)
                        .padStart(2, "0"),

                    String(nMinutes)
                        .padStart(2, "0"),

                    String(nSeconds)
                        .padStart(2, "0")
                ].join(":");
            }

            var sValue =
                String(vTime).trim();

            /*
            * Already formatted HH:mm:ss.
            */
            var aTimeMatch =
                sValue.match(
                    /^(\d{1,2}):(\d{2}):(\d{2})/
                );

            if (aTimeMatch) {
                return (
                    aTimeMatch[1]
                        .padStart(2, "0") +
                    ":" +
                    aTimeMatch[2] +
                    ":" +
                    aTimeMatch[3]
                );
            }

            /*
            * Handle ISO-8601 duration returned by some
            * OData services, for example PT12H47M00S.
            */
            var aDurationMatch =
                sValue.match(
                    /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
                );

            if (aDurationMatch) {
                return [
                    String(
                        Number(
                            aDurationMatch[1] || 0
                        )
                    ).padStart(2, "0"),

                    String(
                        Number(
                            aDurationMatch[2] || 0
                        )
                    ).padStart(2, "0"),

                    String(
                        Number(
                            aDurationMatch[3] || 0
                        )
                    ).padStart(2, "0")
                ].join(":");
            }

            return "";
        },

        _formatTabUpdated: function (
            sReferenceTable,
            sUpdatedSection
        ) {
            var sSection = String(
                sUpdatedSection || ""
            ).trim();

            /*
            * Prefer the user-friendly value returned by
            * UPDSC when available.
            */
            if (sSection) {
                return sSection === "Attachment"
                    ? "Attachments"
                    : sSection;
            }

            var sReference = String(
                sReferenceTable || ""
            )
                .trim()
                .toUpperCase();

            if (!sReference) {
                return "";
            }

            /*
            * Attachment summary records can contain:
            * INS_T_ATTTB
            * INS_T_ATTTB.ATBID
            */
            if (
                sReference.indexOf(
                    "INS_T_ATTTB"
                ) !== -1 ||
                sReference.indexOf(
                    "ATTACH"
                ) !== -1
            ) {
                return "Attachments";
            }

            /*
            * Inspection Details records.
            */
            if (
                sReference.indexOf(
                    "INS_T_INSDT"
                ) !== -1 ||
                sReference === "INSPECTION"
            ) {
                return "Inspection Details";
            }

            /*
            * Inspection Coordinator records.
            */
            if (
                sReference.indexOf(
                    "COORD"
                ) !== -1
            ) {
                return "Coordinator Assignment";
            }

            /*
            * Reviewer assignment records.
            */
            if (
                sReference.indexOf(
                    "REVIEW"
                ) !== -1 ||
                sReference.indexOf(
                    "REVID"
                ) !== -1
            ) {
                return "Reviewer Assignment";
            }

            /*
            * Checklist records.
            */
            if (
                sReference.indexOf(
                    "CHECK"
                ) !== -1 ||
                sReference.indexOf(
                    "CHK"
                ) !== -1
            ) {
                return "Checklist";
            }

            /*
            * Inspection Report records.
            */
            if (
                sReference.indexOf(
                    "REPORT"
                ) !== -1 ||
                sReference.indexOf(
                    "REPT"
                ) !== -1
            ) {
                return "Inspection Report";
            }

            /*
            * Risk Assessment records.
            */
            if (
                sReference.indexOf(
                    "RISK"
                ) !== -1 ||
                sReference.indexOf(
                    "ASSESS"
                ) !== -1
            ) {
                return "Risk Assessment";
            }

            /*
            * Mitigation Measure records.
            */
            if (
                sReference.indexOf(
                    "MITIGATION"
                ) !== -1 ||
                sReference.indexOf(
                    "MITIG"
                ) !== -1
            ) {
                return "Mitigation Measures";
            }

            /*
            * Return a readable fallback without the
            * key-column suffix.
            */
            return String(
                sReferenceTable || ""
            )
                .split(".")[0]
                .replace(/_/g, " ");
        },

        _formatSummaryDate: function (vDate) {
            if (!vDate) {
                return "";
            }
            var oDate = vDate instanceof Date ? vDate : new Date(vDate);
            if (isNaN(oDate.getTime())) {
                return String(vDate);
            }
            var sMonth = String(oDate.getMonth() + 1).padStart(2, "0");
            var sDay = String(oDate.getDate()).padStart(2, "0");
            var sYear = String(oDate.getFullYear());
            return sMonth + "/" + sDay + "/" + sYear;
        },

        _loadEmployeeData: function (sEmployeeUpi) {
            var oObjectModel =
                this.getView().getModel("object");

            var oODataModel =
                this.getOwnerComponent().getModel();

            var sUpi = String(
                sEmployeeUpi || ""
            ).trim();

            var iEmployeeRequestId =
                (this._iEmployeeRequestId || 0) + 1;

            this._iEmployeeRequestId = iEmployeeRequestId;

            if (!oObjectModel || !oODataModel) {
                return Promise.reject(
                    new Error(
                        "Object model or OData model is unavailable."
                    )
                );
            }

            /*
            * Do not call the backend function without EMPUPI.
            */
            if (!sUpi) {
                oObjectModel.setProperty(
                    "/dutyStation",
                    ""
                );

                oObjectModel.setProperty(
                    "/unit",
                    ""
                );

                oObjectModel.setProperty(
                    "/vp",
                    ""
                );

                return Promise.resolve(null);
            }

            oObjectModel.setProperty(
                "/employeeDataLoading",
                true
            );
            var that = this;

            return new Promise(function (
                resolve,
                reject
            ) {
                /*
                * Ak7Pm2Xq9Rv4Ts8W is a backend function,
                * not an entity set.
                */
                oODataModel.callFunction(
                    "/Ak7Pm2Xq9Rv4Ts8W",
                    {
                        method: "GET",

                        urlParameters: {
                            EMPUPI: sUpi
                        },

                        success: function (oData) {
                            if (iEmployeeRequestId !== that._iEmployeeRequestId) {
                                resolve(null);
                                return;
                            }
                            var vEmployeeResult = oData;

                            /*
                            * OData V2 may return the function result
                            * inside "d".
                            */
                            if (
                                vEmployeeResult &&
                                vEmployeeResult.d !== undefined
                            ) {
                                vEmployeeResult =
                                    vEmployeeResult.d;
                            }

                            /*
                            * Ak7Pm2Xq9Rv4Ts8W is a backend function.
                            * The function result may be wrapped under
                            * the function name.
                            */
                            if (
                                vEmployeeResult &&
                                typeof vEmployeeResult === "object" &&
                                vEmployeeResult.Ak7Pm2Xq9Rv4Ts8W !==
                                undefined
                            ) {
                                vEmployeeResult =
                                    vEmployeeResult.Ak7Pm2Xq9Rv4Ts8W;
                            }

                            /*
                            * Handle array/result-set responses.
                            */
                            if (
                                vEmployeeResult &&
                                Array.isArray(
                                    vEmployeeResult.results
                                )
                            ) {
                                vEmployeeResult =
                                    vEmployeeResult.results.length
                                        ? vEmployeeResult.results[0]
                                        : {};
                            }

                            if (Array.isArray(vEmployeeResult)) {
                                vEmployeeResult =
                                    vEmployeeResult.length
                                        ? vEmployeeResult[0]
                                        : {};
                            }

                            /*
                            * AES/backend functions in this service may
                            * return stringified JSON.
                            */
                            if (
                                typeof vEmployeeResult === "string"
                            ) {
                                try {
                                    vEmployeeResult =
                                        JSON.parse(vEmployeeResult);
                                } catch (oParseError) {
                                    console.error(
                                        "Unable to parse employee function response:",
                                        vEmployeeResult,
                                        oParseError
                                    );

                                    vEmployeeResult = {};
                                }
                            }

                            /*
                            * Some function responses wrap the employee
                            * object one level deeper.
                            */
                            if (
                                vEmployeeResult &&
                                vEmployeeResult.EmployeeData
                            ) {
                                vEmployeeResult =
                                    vEmployeeResult.EmployeeData;
                            }

                            var oEmployeeData =
                                vEmployeeResult &&
                                    typeof vEmployeeResult === "object"
                                    ? vEmployeeResult
                                    : {};

                            console.log(
                                "DECRYPTED EMPLOYEE FUNCTION RAW RESPONSE",
                                oData
                            );

                            console.log(
                                "DECRYPTED EMPLOYEE DATA PARSED",
                                {
                                    requestedUpi: sUpi,
                                    employeeData: oEmployeeData
                                }
                            );

                            oObjectModel.setProperty(
                                "/dutyStation",
                                oEmployeeData.DUTYSTATION ||
                                oEmployeeData.DSCDE ||
                                ""
                            );

                            oObjectModel.setProperty(
                                "/unit",
                                oEmployeeData.STAFFUNIT ||
                                ""
                            );

                            oObjectModel.setProperty(
                                "/vp",
                                oEmployeeData.STAFFVP ||
                                ""
                            );

                            /*
                            * Keep the existing UI paths populated
                            * consistently.
                            */
                            if (oEmployeeData.STAFFEMAIL) {
                                oObjectModel.setProperty(
                                    "/staffEmail",
                                    oEmployeeData.STAFFEMAIL
                                );
                            }

                            if (oEmployeeData.STAFFNAME) {
                                oObjectModel.setProperty(
                                    "/inspectorName",
                                    oEmployeeData.STAFFNAME
                                );
                            }

                            if (oEmployeeData.JOBTI) {
                                oObjectModel.setProperty(
                                    "/inspectorJobTitle",
                                    oEmployeeData.JOBTI
                                );
                            }

                            oObjectModel.setProperty(
                                "/employeeData",
                                oEmployeeData
                            );

                            oObjectModel.setProperty(
                                "/employeeDataLoading",
                                false
                            );

                            console.log(
                                "EMPLOYEE DISPLAY FIELDS",
                                {
                                    dutyStation:
                                        oObjectModel.getProperty(
                                            "/dutyStation"
                                        ),

                                    unit:
                                        oObjectModel.getProperty(
                                            "/unit"
                                        ),

                                    vp:
                                        oObjectModel.getProperty(
                                            "/vp"
                                        )
                                }
                            );

                            resolve(oEmployeeData);
                        },

                        error: function (oError) {
                            if (iEmployeeRequestId !== that._iEmployeeRequestId) {
                                resolve(null);
                                return;
                            }
                            oObjectModel.setProperty(
                                "/employeeDataLoading",
                                false
                            );

                            console.error(
                                "Employee data function failed " +
                                "(/Ak7Pm2Xq9Rv4Ts8W):",
                                oError
                            );

                            console.error(
                                "Employee data response:",
                                oError &&
                                oError.responseText
                            );

                            /*
                            * Do not block the inspection page.
                            * Only the decrypted employee fields
                            * remain empty.
                            */
                            oObjectModel.setProperty(
                                "/dutyStation",
                                ""
                            );

                            oObjectModel.setProperty(
                                "/unit",
                                ""
                            );

                            oObjectModel.setProperty(
                                "/vp",
                                ""
                            );

                            reject(oError);
                        }
                    }
                );
            });
        },

        _loadCoordinatorDisplay: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var oODataModel =
                this.getOwnerComponent().getModel();

            if (!oObjectModel || !oODataModel) {
                return Promise.reject(
                    new Error(
                        "Object model or OData model is unavailable."
                    )
                );
            }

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
                            * The Coordinator API may already
                            * return only Coordinator records.
                            * If ISCOD is present, enforce it.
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

                            /*
                            * BFRD fallback:
                            * The configured Coordinators are
                            * Catalina Pulido B and
                            * Ben Ochieng Ogonji.
                            *
                            * Use this only if the Coordinator
                            * API unexpectedly returns no rows.
                            */
                            if (!sCoordinatorDisplay) {
                                sCoordinatorDisplay =
                                    "Catalina Pulido B, " +
                                    "Ben Ochieng Ogonji";
                            }

                            oObjectModel.setProperty(
                                "/coordinator",
                                sCoordinatorDisplay
                            );

                            oObjectModel.setProperty(
                                "/coordinators",
                                aCoordinators
                            );

                            console.log(
                                "COORDINATOR DISPLAY LOADED",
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
                            console.error(
                                "Coordinator list API failed " +
                                "(/T8qL3xNm7Kv2Rp5W):",
                                oError
                            );

                            /*
                            * Preserve the BFRD-required
                            * display even if the lookup API
                            * fails.
                            */
                            var sFallback =
                                "Catalina Pulido B, " +
                                "Ben Ochieng Ogonji";

                            oObjectModel.setProperty(
                                "/coordinator",
                                sFallback
                            );

                            reject(oError);
                        }
                    }
                );
            });
        },

        _loadInspectionChangeHistory: function (sInspectionId) {
            var oODataModel = this.getOwnerComponent().getModel();
            var oObjectModel = this.getView().getModel("object");
            var nInspectionId = Number(sInspectionId);

            if (!oODataModel || !oObjectModel || !Number.isInteger(nInspectionId) || nInspectionId <= 0) {
                if (oObjectModel) {
                    oObjectModel.setProperty("/changeHistory", []);
                }
                return;
            }

            oODataModel.read(
                "/a7k9m2x4q8v1n5c(PARAMID=" + nInspectionId + ")/Set",
                {
                    success: function (oData) {
                        var aRaw = (oData && oData.results) || [];
                        var aChangeHistory = aRaw.map(function (oRow) {
                            var sDate = this._formatSummaryDate(oRow.CRTDT);
                            var sTime = this._formatObjectTime(oRow.CRTTM);
                            return Object.assign({}, oRow, {
                                updatedOnDisplay: sDate

                            });
                        }.bind(this));

                        oObjectModel.setProperty("/changeHistory", aChangeHistory);
                    }.bind(this),
                    error: function (oError) {
                        console.error(
                            "Failed to load Inspection Details change history " +
                            "(/a7k9m2x4q8v1n5c/Set):",
                            oError
                        );
                        oObjectModel.setProperty("/changeHistory", []);
                    }
                }
            );
        },

        _escapePdfHtml: function (vValue) {
            return String(
                vValue === null ||
                    vValue === undefined
                    ? ""
                    : vValue
            )
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        },

        _buildPdfFieldRow: function (
            sLeftLabel,
            vLeftValue,
            sRightLabel,
            vRightValue
        ) {
            return (
                "<tr>" +
                "<th>" +
                this._escapePdfHtml(sLeftLabel) +
                "</th>" +
                "<td>" +
                this._escapePdfHtml(vLeftValue) +
                "</td>" +
                "<th>" +
                this._escapePdfHtml(sRightLabel) +
                "</th>" +
                "<td>" +
                this._escapePdfHtml(vRightValue) +
                "</td>" +
                "</tr>"
            );
        },


        _getFacilitySubTypeTextForPdf: function (oData) {
            var aFacilitySubTypes =
                oData.facilitiesSubTypes || [];

            var sSelectedKey =
                String(
                    oData.facilitySubTypeCode || ""
                );

            var oSelected =
                aFacilitySubTypes.find(function (oItem) {
                    return String(
                        oItem.key || ""
                    ) === sSelectedKey;
                });

            return oSelected
                ? oSelected.text
                : (
                    oData.facilitySubType ||
                    sSelectedKey
                );
        },

        onGenerateInspectionDetailsPdf: function () {
            var oModel =
                this.getView().getModel("object");

            if (!oModel) {
                MessageBox.error(
                    "Inspection data is unavailable."
                );
                return;
            }

            this._downloadInspectionPdf(
                oModel.getData() || {},
                null
            );
        },

        onDownloadChangeHistoryVersion: function (oEvent) {
            var oContext =
                oEvent.getSource()
                    .getBindingContext("object");

            if (!oContext) {
                return;
            }

            var oVersion =
                oContext.getObject();

            if (!oVersion || !oVersion.ENTDT) {
                MessageBox.error(
                    "Version details are not available."
                );
                return;
            }

            var oSnapshot;

            try {
                oSnapshot =
                    typeof oVersion.ENTDT === "string"
                        ? JSON.parse(oVersion.ENTDT)
                        : oVersion.ENTDT;
            } catch (oError) {
                MessageBox.error(
                    "Unable to read this version."
                );
                return;
            }

            this._downloadInspectionPdf(
                oSnapshot,
                oVersion
            );
        },
        _normalizeInspectionPdfData: function (
            oData,
            oVersion
        ) {
            var oModel = this.getView().getModel("object");

            var oCurrent =
                oModel ? oModel.getData() || {} : {};

            var bHistorical = !!oVersion;

            var fnFormatDate = function (sValue) {
                if (!sValue) {
                    return "";
                }

                var aParts = String(sValue)
                    .substring(0, 10)
                    .split("-");

                if (aParts.length !== 3) {
                    return String(sValue);
                }

                return (
                    aParts[1] +
                    "/" +
                    aParts[2] +
                    "/" +
                    aParts[0]
                );
            };

            var fnFindText = function (
                aItems,
                vKey,
                sFallback
            ) {
                var oItem = (aItems || []).find(
                    function (oListItem) {
                        return String(
                            oListItem.key !== undefined
                                ? oListItem.key
                                : oListItem.id
                        ) === String(vKey);
                    }
                );

                return oItem
                    ? (
                        oItem.text ||
                        oItem.name ||
                        sFallback ||
                        ""
                    )
                    : (
                        sFallback ||
                        ""
                    );
            };

            // CURRENT INSPECTION
            if (!bHistorical) {
                return {
                    inspectionNumber:
                        oData.inspectionNumber || "",

                    inspectionType:
                        oData.inspectionType || "",

                    facilitySubType:
                        oData.facilitySubType || "",

                    inspectionDate:
                        oData.inspectionDate || "",

                    dueDate:
                        oData.dueDate || "",

                    missionCode:
                        oData.missionCode || "",

                    createdDate:
                        oData.createdDate || "",

                    createdTime:
                        oData.createdTime || "",

                    createdBy:
                        oData.createdBy || "",

                    status:
                        oData.status || "",

                    coordinator:
                        oData.coordinator || "",

                    comments:
                        oData.comments || "",

                    objectives:
                        oData.objectives || "",

                    buildingCode:
                        oData.buildingCode || "",

                    buildingName:
                        oData.buildingName || "",

                    region:
                        oData.region || "",

                    country:
                        oData.country || "",

                    city:
                        oData.city || "",

                    floor:
                        oData.floor || "",

                    area:
                        oData.area || "",

                    occupancy:
                        oData.buildingOccupancy || "",

                    assignedType:
                        oData.assignedType || "",

                    hsdInspector:
                        oData.hsdInspectorName || "",

                    hsfpInspector:
                        oData.hsfpInspectorName || "",

                    staffUpi:
                        oData.isHsfpAssignment
                            ? oData.hsfpInspectorUpi
                            : oData.hsdInspectorUpi,

                    staffEmail:
                        oData.staffEmail || "",

                    positionTitle:
                        oData.inspectorJobTitle || "",

                    dutyStation:
                        oData.dutyStation || "",

                    vp:
                        oData.vp || "",

                    unit:
                        oData.unit || "",

                    reviewer:
                        oData.reviewerName || "",

                    version: "",
                    versionUpdatedOn: "",
                    versionUpdatedBy: "",
                    versionSection: "",
                    versionDetails: "",
                    versionNotes: ""
                };
            }

            // CHANGE HISTORY VERSION
            return {
                inspectionNumber:
                    oData.INSNM ||
                    oCurrent.inspectionNumber ||
                    "",

                inspectionType:
                    fnFindText(
                        oCurrent.inspectionTypes,
                        oData.INSTY,
                        oCurrent.inspectionType
                    ),

                facilitySubType:
                    fnFindText(
                        oCurrent.facilitiesSubTypes,
                        oData.FASTY,
                        oCurrent.facilitySubType
                    ),

                inspectionDate:
                    fnFormatDate(oData.INSDT),

                dueDate:
                    fnFormatDate(oData.DUEDT),

                missionCode:
                    oData.MCODE || "",

                createdDate:
                    fnFormatDate(oData.CCRDT),

                createdTime:
                    oData.CCRTM || "",

                createdBy:
                    oData.CCRBY || "",

                status:
                    oCurrent.status || "",

                coordinator:
                    oCurrent.coordinator || "",

                comments:
                    oData.INCOM || "",

                objectives:
                    oData.INOBJ || "",

                buildingCode:
                    oData.BULCD || "",

                buildingName:
                    oCurrent.buildingName || "",

                region:
                    oCurrent.region || "",

                country:
                    oCurrent.country || "",

                city:
                    oData.BLCTY || "",

                floor:
                    oData.BLFLR || "",

                area:
                    oData.BLGRS || "",

                occupancy:
                    oData.BLOCU || "",

                assignedType:
                    Number(oData.ASNTY) === 0
                        ? "HSFP Inspector"
                        : "HSD Inspector",

                hsdInspector:
                    String(oData.SDUPI || "") ===
                        String(oCurrent.hsdInspectorUpi || "")
                        ? oCurrent.hsdInspectorName || ""
                        : oData.SDUPI || "",

                hsfpInspector:
                    String(oData.SFUPI || "") ===
                        String(oCurrent.hsfpInspectorUpi || "")
                        ? oCurrent.hsfpInspectorName || ""
                        : oData.SFUPI || "",

                staffUpi:
                    Number(oData.ASNTY) === 0
                        ? oData.SFUPI || ""
                        : oData.SDUPI || "",

                staffEmail:
                    oCurrent.staffEmail || "",

                positionTitle:
                    oCurrent.inspectorJobTitle || "",

                dutyStation:
                    oCurrent.dutyStation || "",

                vp:
                    oCurrent.vp || "",

                unit:
                    oCurrent.unit || "",

                reviewer:
                    oCurrent.reviewerName || "",

                version:
                    oVersion.VERNO || "",

                versionUpdatedOn:
                    [
                        fnFormatDate(oVersion.CRTDT),
                        oVersion.CRTTM || ""
                    ]
                        .filter(Boolean)
                        .join(" "),

                versionUpdatedBy:
                    oVersion.CRTBY || "",

                versionSection:
                    oVersion.UPDSC || "",

                versionDetails:
                    oVersion.UPDDT || "",

                versionNotes:
                    oVersion.NOTNN || ""
            };
        },

        _downloadInspectionPdf: function (
            oInspectionData,
            oVersion
        ) {
            if (
                typeof pdfMake === "undefined" ||
                !pdfMake.createPdf
            ) {
                MessageBox.error(
                    "PDF generation library is unavailable."
                );
                return;
            }

            var oPdfData =
                this._normalizeInspectionPdfData(
                    oInspectionData,
                    oVersion
                );

            var oDocumentDefinition =
                this._buildInspectionPdfDefinition(
                    oPdfData
                );

            var sFileName =
                "Inspection_" +
                (
                    oPdfData.inspectionNumber ||
                    "Details"
                );

            if (oVersion && oVersion.VERNO) {
                sFileName +=
                    "_Version_" +
                    oVersion.VERNO;
            }

            sFileName += ".pdf";

            window.pdfMake
                .createPdf(oDocumentDefinition)
                .download(sFileName);
        },


        _buildInspectionPdfDefinition: function (oData) {
            var fnValue = function (vValue) {
                return String(
                    vValue === null ||
                        vValue === undefined
                        ? ""
                        : vValue
                );
            };

            var fnRow = function (
                sLabel1,
                vValue1,
                sLabel2,
                vValue2
            ) {
                return [
                    {
                        text: sLabel1,
                        bold: true,
                        fillColor: "#EAF1F5"
                    },
                    {
                        text: fnValue(vValue1)
                    },
                    {
                        text: sLabel2,
                        bold: true,
                        fillColor: "#EAF1F5"
                    },
                    {
                        text: fnValue(vValue2)
                    }
                ];
            };

            var fnSection = function (sText) {
                return {
                    text: sText,
                    color: "#FFFFFF",
                    background: "#002B4D",
                    bold: true,
                    alignment: "center",
                    margin: [0, 10, 0, 4]
                };
            };

            var aContent = [
                {
                    columns: [
                        {
                            text: "Inspection Details",
                            bold: true,
                            fontSize: 14,
                            color: "#FFFFFF"
                        },
                        {
                            text:
                                "Inspection ID: " +
                                fnValue(
                                    oData.inspectionNumber
                                ),
                            bold: true,
                            alignment: "right",
                            color: "#FFFFFF"
                        }
                    ],

                    fillColor: "#002B4D",
                    margin: [6, 6, 6, 6]
                },

                fnSection("Inspection Information"),

                {
                    table: {
                        widths: [
                            "18%",
                            "32%",
                            "18%",
                            "32%"
                        ],

                        body: [
                            fnRow(
                                "Inspection Number",
                                oData.inspectionNumber,
                                "Inspection Date",
                                oData.inspectionDate
                            ),

                            fnRow(
                                "Inspection Type",
                                oData.inspectionType,
                                "Due Date",
                                oData.dueDate
                            ),

                            fnRow(
                                "Facilities Sub-Type",
                                oData.facilitySubType,
                                "Mission Code",
                                oData.missionCode
                            ),

                            fnRow(
                                "Created Date",
                                oData.createdDate,
                                "Created Time",
                                oData.createdTime
                            ),

                            fnRow(
                                "Created By",
                                oData.createdBy,
                                "Status",
                                oData.status
                            ),

                            fnRow(
                                "Coordinator",
                                oData.coordinator,
                                "Inspection Objectives",
                                oData.objectives
                            ),

                            fnRow(
                                "Inspection Comments",
                                oData.comments,
                                "Reviewer",
                                oData.reviewer
                            )
                        ]
                    }
                },

                fnSection("Building Information"),

                {
                    table: {
                        widths: [
                            "18%",
                            "32%",
                            "18%",
                            "32%"
                        ],

                        body: [
                            fnRow(
                                "Building Code",
                                oData.buildingCode,
                                "Building Name",
                                oData.buildingName
                            ),

                            fnRow(
                                "Region",
                                oData.region,
                                "Country",
                                oData.country
                            ),

                            fnRow(
                                "City",
                                oData.city,
                                "Floor",
                                oData.floor
                            ),

                            fnRow(
                                "Area (in square meter)",
                                oData.area,
                                "Building Occupancy",
                                oData.occupancy
                            )
                        ]
                    }
                },

                fnSection("Inspector Assignment"),

                {
                    table: {
                        widths: [
                            "18%",
                            "32%",
                            "18%",
                            "32%"
                        ],

                        body: [
                            fnRow(
                                "Assigned Type",
                                oData.assignedType,
                                "Assigned Reviewer",
                                oData.reviewer
                            ),

                            fnRow(
                                "Assigned HSD Inspector",
                                oData.hsdInspector,
                                "Assigned HSFP Inspector",
                                oData.hsfpInspector
                            ),

                            fnRow(
                                "Staff UPI",
                                oData.staffUpi,
                                "Staff Email",
                                oData.staffEmail
                            ),

                            fnRow(
                                "Staff Position Title",
                                oData.positionTitle,
                                "Staff Duty Station",
                                oData.dutyStation
                            ),

                            fnRow(
                                "Staff VP",
                                oData.vp,
                                "Staff Unit",
                                oData.unit
                            )
                        ]
                    }
                }
            ];

            if (oData.version) {
                aContent.push(
                    fnSection("Version Information"),

                    {
                        table: {
                            widths: [
                                "18%",
                                "32%",
                                "18%",
                                "32%"
                            ],

                            body: [
                                fnRow(
                                    "Version",
                                    oData.version,
                                    "Updated On",
                                    oData.versionUpdatedOn
                                ),

                                fnRow(
                                    "Updated By",
                                    oData.versionUpdatedBy,
                                    "Updated Section",
                                    oData.versionSection
                                ),

                                fnRow(
                                    "Notes",
                                    oData.versionNotes,
                                    "Updated Details",
                                    oData.versionDetails
                                )
                            ]
                        }
                    }
                );
            }

            return {
                pageSize: "A4",
                pageOrientation: "landscape",
                pageMargins: [
                    25,
                    25,
                    25,
                    30
                ],

                content: aContent,

                defaultStyle: {
                    fontSize: 8
                },

                footer: function (
                    iCurrentPage,
                    iPageCount
                ) {
                    return {
                        columns: [
                            {
                                text:
                                    oData.inspectionNumber || "",
                                alignment: "left"
                            },
                            {
                                text:
                                    "Page " +
                                    iCurrentPage +
                                    " of " +
                                    iPageCount,
                                alignment: "right"
                            }
                        ],
                        margin: [25, 5, 25, 0],
                        fontSize: 8
                    };
                }
            };
        },

        onChangeHistoryVersionInfo: function (oEvent) {
            var oContext =
                oEvent.getSource()
                    .getBindingContext("object");

            if (!oContext) {
                return;
            }

            var oVersion =
                oContext.getObject();

            MessageBox.information(
                "Version " +
                oVersion.VERNO +
                " contains the Inspection Details saved for this change.",
                {
                    title: "Information"
                }
            );
        },


        _loadSummaryList: function (sInspectionId) {
            var oODataModel = this.getOwnerComponent().getModel();
            var oObjectModel = this.getView().getModel("object");
            if (!oODataModel || !sInspectionId) {
                return;
            }

            oODataModel.read("/Mx7Qk2Vp8Ls4Ny9T(PARAMID=" + sInspectionId + ")/Set", {
                success: function (oData) {
                    var aRaw = (oData && oData.results) || [];
                    var aNormalized = aRaw.map(function (oRow) {
                        return Object.assign({}, oRow, {
                            tabUpdatedDisplay: this._formatTabUpdated(oRow.REFTB, oRow.UPDSC),
                            updatedOnDisplay: this._formatSummaryDate(oRow.CRTDT)
                        });
                    }.bind(this));

                    oObjectModel.setProperty("/summaryList", aNormalized);
                    this._applySummarySubTabFilter();
                }.bind(this),
                error: function (oError) {
                    console.error("Failed to load summary list (/Mx7Qk2Vp8Ls4Ny9T/Set):", oError);
                    oObjectModel.setProperty("/summaryList", []);
                    oObjectModel.setProperty("/filteredSummaryList", []);
                }
            });
        },

        onSummarySubTabChange: function (oEvent) {
            var oItem = oEvent.getParameter("item");
            if (oItem) {
                this.getView().getModel("object").setProperty("/summarySubTab", oItem.getKey());
            }
            this._applySummarySubTabFilter();
        },

        _applySummarySubTabFilter: function () {
            var oModel = this.getView().getModel("object");
            var sSubTab = oModel.getProperty("/summarySubTab");

            if (sSubTab === "email") {
                oModel.setProperty("/filteredSummaryList", []);
                return;
            }

            var aAll = oModel.getProperty("/summaryList") || [];
            oModel.setProperty("/filteredSummaryList", aAll);
        },

        onToggleEdit: function () {
            var oModel = this.getView().getModel("object");
            oModel.setProperty("/editable", !oModel.getProperty("/editable"));
        },

        onCancelInspectionDetails: function () {
            var oObjectModel =
                this.getView().getModel("object");

            if (
                !oObjectModel ||
                !this._oOriginalInspectionDetails
            ) {
                return;
            }

            var oAuthorization =
                oObjectModel.getProperty(
                    "/authorization"
                );

            var aAttachments =
                oObjectModel.getProperty(
                    "/attachments"
                ) || [];

            var aSummaryList =
                oObjectModel.getProperty(
                    "/summaryList"
                ) || [];

            var aFilteredSummaryList =
                oObjectModel.getProperty(
                    "/filteredSummaryList"
                ) || [];

            // Preserve asynchronously resolved display-only information.
            var oDisplayDetails = {
                coordinator: oObjectModel.getProperty("/coordinator"),
                coordinators: oObjectModel.getProperty("/coordinators"),

                reviewerName: oObjectModel.getProperty("/reviewerName"),
                selectedReviewerName: oObjectModel.getProperty("/selectedReviewerName"),

                staffEmail: oObjectModel.getProperty("/staffEmail"),
                inspectorJobTitle: oObjectModel.getProperty("/inspectorJobTitle"),
                dutyStation: oObjectModel.getProperty("/dutyStation"),
                vp: oObjectModel.getProperty("/vp"),
                unit: oObjectModel.getProperty("/unit")
            };

            oObjectModel.setData(
                JSON.parse(
                    JSON.stringify(
                        this._oOriginalInspectionDetails
                    )
                )
            );

            // Restore asynchronously loaded display-only information.
            Object.keys(oDisplayDetails).forEach(function (sProperty) {
                if (oDisplayDetails[sProperty] !== undefined) {
                    oObjectModel.setProperty(
                        "/" + sProperty,
                        oDisplayDetails[sProperty]
                    );
                }
            });

            /*
            * Preserve asynchronously loaded page state.
            */
            oObjectModel.setProperty(
                "/authorization",
                oAuthorization
            );

            oObjectModel.setProperty(
                "/attachments",
                aAttachments
            );

            oObjectModel.setProperty(
                "/summaryList",
                aSummaryList
            );

            oObjectModel.setProperty(
                "/filteredSummaryList",
                aFilteredSummaryList
            );

            MessageToast.show(
                "Inspection Detail changes were discarded."
            );
        },

        _buildInspectionDetailsUpdatePayload: function () {
            var oModel =
                this.getView().getModel("object");
            var oData =
                oModel.getData() || {};

            var oOriginal =
                this._oOriginalInspectionDetails || {};

            var nInspectionId =
                Number(
                    oData.inspectionId ||
                    this._sCurrentInspectionId
                );

            if (
                !Number.isInteger(nInspectionId) ||
                nInspectionId <= 0
            ) {
                throw new Error(
                    "Cannot update the inspection because " +
                    "the existing INSID is missing."
                );
            }

            var oTimestamp =
                this._getActionTimestamp();

            /*
             * Compare values safely.
             * This avoids false changes caused by
             * number/string differences such as 6 vs "6".
             */
            var fnChanged = function (vCurrent, vOriginal) {
                var fnNormalize = function (vValue) {
                    if (
                        vValue === null ||
                        vValue === undefined
                    ) {
                        return "";
                    }

                    return String(vValue).trim();
                };

                return (
                    fnNormalize(vCurrent) !==
                    fnNormalize(vOriginal)
                );
            };

            var aUpdatedSections = [];

            /*
             * Inspection Information
             */
            if (
                fnChanged(
                    oData.facilitySubTypeCode,
                    oOriginal.facilitySubTypeCode
                ) ||
                fnChanged(
                    oData.inspectionDateIso,
                    oOriginal.inspectionDateIso
                ) ||
                fnChanged(
                    oData.dueDateIso,
                    oOriginal.dueDateIso
                ) ||
                fnChanged(
                    oData.missionCode,
                    oOriginal.missionCode
                ) ||
                fnChanged(
                    oData.comments,
                    oOriginal.comments
                ) ||
                fnChanged(
                    oData.objectives,
                    oOriginal.objectives
                )
            ) {
                aUpdatedSections.push(
                    "Inspection Information"
                );
            }

            /*
             * Building Information
             *
             * Building Code selection populates the other
             * building fields, so include all values belonging
             * to this panel in the comparison.
             */
            if (
                fnChanged(
                    oData.buildingId,
                    oOriginal.buildingId
                ) ||
                fnChanged(
                    oData.buildingCode,
                    oOriginal.buildingCode
                ) ||
                fnChanged(
                    oData.regionId,
                    oOriginal.regionId
                ) ||
                fnChanged(
                    oData.countryId,
                    oOriginal.countryId
                ) ||
                fnChanged(
                    oData.city,
                    oOriginal.city
                ) ||
                fnChanged(
                    oData.buildingOccupancy,
                    oOriginal.buildingOccupancy
                ) ||
                fnChanged(
                    oData.area,
                    oOriginal.area
                ) ||
                fnChanged(
                    oData.floor,
                    oOriginal.floor
                )
            ) {
                aUpdatedSections.push(
                    "Building Information"
                );
            }

            /*
             * Inspector Assignment
             */
            if (
                fnChanged(
                    oData.assignedTypeCode,
                    oOriginal.assignedTypeCode
                ) ||
                fnChanged(
                    oData.hsdInspectorUpi || oData.sdupi,
                    oOriginal.hsdInspectorUpi ||
                    oOriginal.sdupi
                ) ||
                fnChanged(
                    oData.hsfpInspectorUpi || oData.sfupi,
                    oOriginal.hsfpInspectorUpi ||
                    oOriginal.sfupi
                )
            ) {
                aUpdatedSections.push(
                    "Inspector Assignment"
                );
            }

            return {
                InspectionDetails: {
                    INSID: nInspectionId,
                    INSTY: Number(
                        oData.inspectionTypeCode
                    ),
                    FASTY: Number(
                        oData.facilitySubTypeCode
                    ),
                    BULID: Number(
                        oData.buildingId
                    ),
                    REGID: Number(
                        oData.regionId
                    ),
                    BULCD: String(
                        oData.buildingCode || ""
                    ),
                    BLCTY: String(
                        oData.city || ""
                    ),
                    CCOID: Number(
                        oData.countryId
                    ),
                    BLOCU: Number(
                        oData.buildingOccupancy
                    ),
                    BLGRS: Number(
                        oData.area
                    ),
                    BLFLR: Number(
                        oData.floor
                    ),
                    CCRDT:
                        this._formatObjectDateIso(
                            oData.createdDate
                        ),
                    CCRTM: String(
                        oData.createdTime || ""
                    ),
                    CCRBY: String(
                        oData.createdBy || ""
                    ),
                    MCODE: String(
                        oData.missionCode || ""
                    ),
                    ASNTY: Number(
                        oData.assignedTypeCode
                    ),
                    SDUPI: String(
                        oData.hsdInspectorUpi ||
                        oData.sdupi ||
                        ""
                    ),
                    SFUPI:
                        oData.hsfpInspectorUpi ||
                        oData.sfupi ||
                        null,
                    DUEDT: String(
                        oData.dueDateIso || ""
                    ),
                    INSDT: String(
                        oData.inspectionDateIso || ""
                    ),
                    INCOM: String(
                        oData.comments || ""
                    ),
                    INOBJ: String(
                        oData.objectives || ""
                    ),
                    SUBDT: oTimestamp.SUBDT,
                    SUBTI: oTimestamp.SUBTI,
                    TIMZO: oTimestamp.TIMZO,
                    ISAVE: true
                },

                UpdatedSections:
                    aUpdatedSections.join(", ")
            };
        },

        onSaveObject: function () {
            var oObjectModel = this.getView().getModel("object");
            var oData = oObjectModel.getData();

            var oWorklistModel =
                this.getOwnerComponent()
                    .getModel("worklist");

            var oSelected =
                oWorklistModel &&
                oWorklistModel.getProperty(
                    "/selectedInspection"
                );
            if (oWorklistModel) {
                oWorklistModel.setProperty("/selectedInspection", Object.assign({}, oData));
            }

            MessageToast.show("Inspection details updated.");
        },

        onCloseObject: function () {
            this.onNavBack();
        },

        onNavBack: function () {
            var sPreviousHash = History.getInstance().getPreviousHash();
            if (sPreviousHash !== undefined) {
                window.history.go(-1);
                return;
            }
            var oRouter = this.getOwnerComponent().getRouter();
            if (oRouter) {
                oRouter.navTo("RouteWorklist", {}, true);
            }
        },

        _loadReviewers: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var oODataModel =
                this.getOwnerComponent().getModel();

            if (!oObjectModel || !oODataModel) {
                return Promise.reject(
                    new Error(
                        "Object model or OData model is unavailable."
                    )
                );
            }

            var bAlreadyLoaded = Boolean(
                oObjectModel.getProperty(
                    "/reviewersLoaded"
                )
            );

            if (bAlreadyLoaded) {
                return Promise.resolve(
                    oObjectModel.getProperty(
                        "/reviewers"
                    ) || []
                );
            }

            if (this._reviewersPromise) {
                return this._reviewersPromise;
            }

            oObjectModel.setProperty(
                "/reviewersLoading",
                true
            );

            this._reviewersPromise =
                new Promise(function (resolve, reject) {
                    oODataModel.read(
                        "/K3vX8mQp2Nr7Ls9T",
                        {
                            success: function (oData) {
                                var aReviewerData =
                                    (
                                        oData &&
                                        oData.results
                                    ) || [];

                                var aReviewers =
                                    aReviewerData
                                        .filter(function (
                                            oReviewer
                                        ) {
                                            return Number(
                                                oReviewer.ISREW ||
                                                0
                                            ) === 1;
                                        })
                                        .map(function (
                                            oReviewer
                                        ) {
                                            return {
                                                upi:
                                                    oReviewer.STAFFUPI ||
                                                    "",

                                                name:
                                                    oReviewer.STAFFNAME ||
                                                    oReviewer.STAFFUPI ||
                                                    "",

                                                email:
                                                    oReviewer.STAFFEMAIL ||
                                                    "",

                                                jobTitle:
                                                    oReviewer.JOBTI ||
                                                    "",

                                                countryId:
                                                    oReviewer.CCOID,

                                                isCoordinator:
                                                    Number(
                                                        oReviewer.ISCOD ||
                                                        0
                                                    ) === 1,

                                                isReviewer:
                                                    Number(
                                                        oReviewer.ISREW ||
                                                        0
                                                    ) === 1
                                            };
                                        });

                                oObjectModel.setProperty(
                                    "/reviewers",
                                    aReviewers
                                );

                                oObjectModel.setProperty(
                                    "/reviewerSuggestions",
                                    aReviewers
                                );

                                oObjectModel.setProperty(
                                    "/reviewersLoaded",
                                    true
                                );

                                oObjectModel.setProperty(
                                    "/reviewersLoading",
                                    false
                                );

                                this._reviewersPromise = null;

                                resolve(aReviewers);
                            }.bind(this),

                            error: function (oError) {
                                oObjectModel.setProperty(
                                    "/reviewersLoading",
                                    false
                                );

                                this._reviewersPromise = null;

                                console.error(
                                    "Reviewer list API failed:",
                                    oError
                                );

                                reject(oError);
                            }.bind(this)
                        }
                    );
                }.bind(this));

            return this._reviewersPromise;
        },

        onOpenReviewerValueHelp: function () {
            var oObjectModel =
                this.getView().getModel("object");
            console.log("COORDINATOR REVIEWER DEBUG", {
                authorization:
                    oObjectModel.getProperty("/authorization"),
                existingReviewer:
                    oObjectModel.getProperty("/reviewer"),
                selectedReviewerUpi:
                    oObjectModel.getProperty("/selectedReviewerUpi"),
                status:
                    oObjectModel.getProperty("/status"),
                statusCode:
                    oObjectModel.getProperty("/statusCode")
            });

            var bCanAssignReviewer = Boolean(
                oObjectModel.getProperty(
                    "/authorization/capabilities/assignReviewer"
                )
            );

            if (!bCanAssignReviewer) {
                MessageBox.error(
                    "You are not authorized to assign a Reviewer."
                );

                return;
            }

            if (!this._oReviewerDialog) {
                this._oReviewerDialog =
                    new SelectDialog({
                        title: "Reviewer",

                        noDataText:
                            "No Reviewers found",

                        rememberSelections: false,

                        multiSelect: false,

                        growing: true,

                        growingThreshold: 30,

                        search: this
                            .onReviewerDialogSearch
                            .bind(this),

                        liveChange: this
                            .onReviewerDialogSearch
                            .bind(this),

                        confirm: this
                            .onReviewerDialogConfirm
                            .bind(this),

                        cancel: function () {
                            this._clearReviewerDialogFilter();
                        }.bind(this),

                        items: {
                            path: "object>/reviewers",

                            templateShareable: false,

                            template: new StandardListItem({
                                title: "{object>name}",
                                info: "{object>upi}",
                                infoState: "None",
                                type: "Active"
                            })
                        }
                    });

                this._oReviewerDialog.addStyleClass("centeredSelectDialogTitle");

                this._oReviewerDialog.setModel(
                    oObjectModel,
                    "object"
                );

                this.getView().addDependent(
                    this._oReviewerDialog
                );
            }

            this._oReviewerDialog.setBusy(true);
            this._oReviewerDialog.open();

            /*
            * API 23 is called here only when the
            * Reviewer value-help dialog is opened.
            */
            this._loadReviewers()
                .then(function () {
                    this._oReviewerDialog.setBusy(
                        false
                    );
                }.bind(this))
                .catch(function () {
                    this._oReviewerDialog.setBusy(
                        false
                    );

                    this._oReviewerDialog.close();

                    MessageBox.error(
                        "Unable to load the Reviewer list."
                    );
                }.bind(this));
        },

        onReviewerDialogSearch: function (oEvent) {
            var sSearchValue = String(
                oEvent.getParameter("value") || ""
            ).trim();

            var oBinding =
                oEvent.getSource().getBinding(
                    "items"
                );

            if (!oBinding) {
                return;
            }

            if (!sSearchValue) {
                oBinding.filter([]);
                return;
            }

            var oSearchFilter =
                new Filter({
                    filters: [
                        new Filter(
                            "name",
                            FilterOperator.Contains,
                            sSearchValue
                        ),

                        new Filter(
                            "upi",
                            FilterOperator.Contains,
                            sSearchValue
                        ),

                        new Filter(
                            "email",
                            FilterOperator.Contains,
                            sSearchValue
                        ),

                        new Filter(
                            "jobTitle",
                            FilterOperator.Contains,
                            sSearchValue
                        )
                    ],

                    and: false
                });

            oBinding.filter(
                [oSearchFilter]
            );
        },

        onReviewerDialogConfirm: function (oEvent) {
            var oSelectedItem =
                oEvent.getParameter(
                    "selectedItem"
                );

            if (!oSelectedItem) {
                return;
            }

            var oContext =
                oSelectedItem.getBindingContext(
                    "object"
                );

            if (!oContext) {
                return;
            }

            var oReviewer =
                oContext.getObject();

            var oObjectModel =
                this.getView().getModel("object");

            oObjectModel.setProperty(
                "/selectedReviewerUpi",
                oReviewer.upi
            );

            oObjectModel.setProperty(
                "/selectedReviewerName",
                oReviewer.name
            );

            oObjectModel.setProperty(
                "/selectedReviewerEmail",
                oReviewer.email
            );

            oObjectModel.setProperty(
                "/selectedReviewerJobTitle",
                oReviewer.jobTitle
            );

            this._clearReviewerDialogFilter();
            this.onAssignReviewer();
        },

        _clearReviewerDialogFilter: function () {
            if (!this._oReviewerDialog) {
                return;
            }

            var oBinding =
                this._oReviewerDialog.getBinding(
                    "items"
                );

            if (oBinding) {
                oBinding.filter([]);
            }
        },

        _filterReviewerSuggestions: function (
            sQuery
        ) {
            var oObjectModel =
                this.getView().getModel("object");

            var aReviewers =
                oObjectModel.getProperty(
                    "/reviewers"
                ) || [];

            var sNormalizedQuery = String(
                sQuery || ""
            )
                .trim()
                .toLowerCase();

            var aFilteredReviewers =
                !sNormalizedQuery
                    ? aReviewers
                    : aReviewers.filter(function (
                        oReviewer
                    ) {
                        return (
                            String(
                                oReviewer.name || ""
                            )
                                .toLowerCase()
                                .indexOf(
                                    sNormalizedQuery
                                ) !== -1 ||

                            String(
                                oReviewer.upi || ""
                            )
                                .toLowerCase()
                                .indexOf(
                                    sNormalizedQuery
                                ) !== -1 ||

                            String(
                                oReviewer.email || ""
                            )
                                .toLowerCase()
                                .indexOf(
                                    sNormalizedQuery
                                ) !== -1 ||

                            String(
                                oReviewer.jobTitle || ""
                            )
                                .toLowerCase()
                                .indexOf(
                                    sNormalizedQuery
                                ) !== -1
                        );
                    });

            oObjectModel.setProperty(
                "/reviewerSuggestions",
                aFilteredReviewers.slice(0, 30)
            );
        },

        onReviewerSuggest: function (oEvent) {
            var sQuery = String(
                oEvent.getParameter(
                    "suggestValue"
                ) || ""
            ).trim();

            var oObjectModel =
                this.getView().getModel("object");

            /*
            * If text changes after selecting a Reviewer,
            * clear the stored UPI. Assignment must use a
            * selected suggestion, not arbitrary text.
            */
            var sSelectedName = String(
                oObjectModel.getProperty(
                    "/selectedReviewerName"
                ) || ""
            );

            if (
                sSelectedName &&
                sQuery !== sSelectedName
            ) {
                oObjectModel.setProperty(
                    "/selectedReviewerUpi",
                    ""
                );
            }

            this._loadReviewers()
                .then(function () {
                    this._filterReviewerSuggestions(
                        sQuery
                    );
                }.bind(this))
                .catch(function () {
                    oObjectModel.setProperty(
                        "/reviewerSuggestions",
                        []
                    );
                });
        },

        onReviewerInputFocus: function () {
            this._loadReviewers()
                .then(function () {
                    this._filterReviewerSuggestions(
                        ""
                    );
                }.bind(this))
                .catch(function () {
                    // Error is already handled in _loadReviewers.
                });
        },

        onReviewerSuggestionSelected: function (
            oEvent
        ) {
            var oSelectedItem =
                oEvent.getParameter(
                    "selectedItem"
                );

            if (!oSelectedItem) {
                return;
            }

            var oObjectModel =
                this.getView().getModel("object");

            var sReviewerUpi =
                oSelectedItem.getKey();

            var aReviewers =
                oObjectModel.getProperty(
                    "/reviewers"
                ) || [];

            var oReviewer =
                aReviewers.find(function (
                    oEntry
                ) {
                    return String(
                        oEntry.upi || ""
                    ).toLowerCase() ===
                        String(
                            sReviewerUpi || ""
                        ).toLowerCase();
                });

            if (!oReviewer) {
                oObjectModel.setProperty(
                    "/selectedReviewerUpi",
                    ""
                );

                oObjectModel.setProperty(
                    "/selectedReviewerName",
                    ""
                );

                return;
            }

            oObjectModel.setProperty(
                "/selectedReviewerUpi",
                oReviewer.upi
            );

            oObjectModel.setProperty(
                "/selectedReviewerName",
                oReviewer.name
            );
        },

        _getActionTimestamp: function () {
            var oNow = new Date();
            var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({ pattern: "yyyy-MM-dd" });
            var oTimeFormat = sap.ui.core.format.DateFormat.getTimeInstance({ pattern: "HH:mm:ss" });
            return {
                SUBDT: oDateFormat.format(oNow),
                SUBTI: oTimeFormat.format(oNow),
                TIMZO: Intl.DateTimeFormat().resolvedOptions().timeZone || ""
            };
        },

        _parseActionResponse: function (oData, aKeys) {
            var vRaw = oData;
            if (oData && oData.d) {
                vRaw = oData.d;
            }
            if (typeof vRaw === "object" && vRaw !== null) {
                for (var i = 0; i < aKeys.length; i++) {
                    if (vRaw[aKeys[i]]) {
                        vRaw = vRaw[aKeys[i]];
                        break;
                    }
                }
            }
            if (typeof vRaw === "string") {
                try {
                    return JSON.parse(vRaw);
                } catch (oError) {
                    return { Message: vRaw };
                }
            }
            return vRaw || {};
        },

        onAssignReviewer: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var bCanAssignReviewer = Boolean(
                oObjectModel.getProperty(
                    "/authorization/capabilities/assignReviewer"
                )
            );

            if (!bCanAssignReviewer) {
                MessageBox.error(
                    "You are not authorized to assign a Reviewer."
                );

                return;
            }

            var sReviewerUpi = String(
                oObjectModel.getProperty(
                    "/selectedReviewerUpi"
                ) || ""
            )
                .trim()
                .toLowerCase();

            var sInspectionId = String(
                oObjectModel.getProperty(
                    "/inspectionId"
                ) || ""
            ).trim();

            var sInspectionStatus = String(
                oObjectModel.getProperty(
                    "/status"
                ) || ""
            ).trim();

            var vStatusCode =
                oObjectModel.getProperty(
                    "/statusCode"
                );

            if (
                !sInspectionId ||
                !/^\d+$/.test(sInspectionId)
            ) {
                MessageBox.error(
                    "A valid Inspection ID is required."
                );

                return;
            }

            if (!sReviewerUpi) {
                MessageBox.error(
                    "Select a Reviewer from the Reviewer dialog."
                );

                return;
            }

            var aReviewers =
                oObjectModel.getProperty(
                    "/reviewers"
                ) || [];

            var oSelectedReviewer =
                aReviewers.find(function (
                    oReviewer
                ) {
                    return String(
                        oReviewer.upi || ""
                    )
                        .trim()
                        .toLowerCase() === sReviewerUpi;
                });

            if (!oSelectedReviewer) {
                MessageBox.error(
                    "The selected Reviewer is not available in the Reviewer list."
                );

                return;
            }

            if (
                Number(
                    oSelectedReviewer.isReviewer
                ) !== 1 &&
                oSelectedReviewer.isReviewer !== true
            ) {
                MessageBox.error(
                    "The selected employee is not configured as a Reviewer."
                );

                return;
            }

            var oTimestamp =
                this._getActionTimestamp();

            var oInspectionDetails = {
                INSID:
                    Number(sInspectionId),

                REVID:
                    String(
                        oSelectedReviewer.upi || ""
                    )
                        .trim()
                        .toLowerCase(),

                SUBDT:
                    String(oTimestamp.SUBDT),

                SUBTI:
                    String(oTimestamp.SUBTI),

                TIMZO:
                    String(oTimestamp.TIMZO)
            };

            var oRequestBody = {
                PAYLOAD:
                    JSON.stringify({
                        InspectionDetails:
                            oInspectionDetails
                    })
            };

            console.log(
                "ASSIGN REVIEWER REQUEST",
                {
                    endpoint:
                        "/W7kN2xQm9Lp4Rv8T",

                    inspectionStatus:
                        sInspectionStatus,

                    statusCode:
                        vStatusCode,

                    reviewer:
                        oSelectedReviewer,

                    requestBody:
                        oRequestBody,

                    parsedPayload:
                        JSON.parse(
                            oRequestBody.PAYLOAD
                        )
                }
            );

            var oODataModel =
                this.getOwnerComponent().getModel();

            if (!oODataModel) {
                MessageBox.error(
                    "Inspection service is unavailable."
                );

                return;
            }

            oObjectModel.setProperty(
                "/busy",
                true
            );

            oODataModel.create(
                "/W7kN2xQm9Lp4Rv8T",
                oRequestBody,
                {
                    success: function (oData) {
                        oObjectModel.setProperty(
                            "/busy",
                            false
                        );

                        console.log(
                            "ASSIGN REVIEWER RESPONSE",
                            oData
                        );

                        var oResult =
                            this._parseActionResponse(
                                oData,
                                [
                                    "W7kN2xQm9Lp4Rv8T",
                                    "P8nK4xVm2Qr7Ls9T"
                                ]
                            );

                        oObjectModel.setProperty(
                            "/reviewer",
                            oSelectedReviewer.upi
                        );

                        oObjectModel.setProperty(
                            "/reviewerName",
                            oSelectedReviewer.name
                        );

                        oObjectModel.setProperty(
                            "/selectedReviewerUpi",
                            oSelectedReviewer.upi
                        );

                        oObjectModel.setProperty(
                            "/selectedReviewerName",
                            oSelectedReviewer.name
                        );

                        MessageBox.success(
                            oResult.Message ||
                            "Reviewer is assigned successfully."
                        );

                        this._loadSummaryList(
                            sInspectionId
                        );

                        this._loadInspectionChangeHistory(
                            sInspectionId
                        );

                        this._reloadInspectionAuthorization(
                            sInspectionId
                        );


                    }.bind(this),

                    error: function (oError) {
                        oObjectModel.setProperty(
                            "/busy",
                            false
                        );

                        var sResponseText =
                            oError &&
                                oError.responseText
                                ? oError.responseText
                                : "";

                        var oBackendError = {};

                        if (sResponseText) {
                            try {
                                oBackendError =
                                    JSON.parse(
                                        sResponseText
                                    );
                            } catch (oParseError) {
                                oBackendError = {
                                    raw:
                                        sResponseText
                                };
                            }
                        }

                        console.error(
                            "ASSIGN REVIEWER API FAILED",
                            {
                                endpoint:
                                    "/W7kN2xQm9Lp4Rv8T",

                                inspectionId:
                                    sInspectionId,

                                inspectionStatus:
                                    sInspectionStatus,

                                statusCode:
                                    vStatusCode,

                                selectedReviewerUpi:
                                    sReviewerUpi,

                                requestBody:
                                    oRequestBody,

                                error:
                                    oError,

                                backendResponse:
                                    oBackendError
                            }
                        );

                        var sBackendMessage =
                            oBackendError &&
                                oBackendError.error &&
                                oBackendError.error.message
                                ? (
                                    oBackendError.error
                                        .message.value ||
                                    oBackendError.error
                                        .message
                                )
                                : "";

                        MessageBox.error(
                            sBackendMessage &&
                                sBackendMessage !==
                                "Internal Server Error"
                                ? sBackendMessage
                                : (
                                    "Reviewer assignment failed. " +
                                    "Inspection status: " +
                                    (
                                        sInspectionStatus ||
                                        vStatusCode ||
                                        "Unknown"
                                    ) +
                                    "."
                                )
                        );
                    }
                }
            );
        },

        onChangeReviewerSearch: function (oEvent) {
            var sSearchValue =
                String(
                    oEvent.getParameter("value") || ""
                ).trim();

            var oBinding =
                oEvent.getSource().getBinding(
                    "items"
                );

            if (!oBinding) {
                return;
            }

            if (!sSearchValue) {
                oBinding.filter([]);
                return;
            }

            oBinding.filter([
                new Filter({
                    filters: [
                        new Filter(
                            "name",
                            FilterOperator.Contains,
                            sSearchValue
                        ),

                        new Filter(
                            "upi",
                            FilterOperator.Contains,
                            sSearchValue
                        ),

                        new Filter(
                            "email",
                            FilterOperator.Contains,
                            sSearchValue
                        ),

                        new Filter(
                            "jobTitle",
                            FilterOperator.Contains,
                            sSearchValue
                        )
                    ],

                    and: false
                })
            ]);
        },

        onChangeReviewerSelected: function (
            oEvent
        ) {
            var oSelectedItem =
                oEvent.getParameter(
                    "selectedItem"
                );

            if (!oSelectedItem) {
                return;
            }

            var oContext =
                oSelectedItem.getBindingContext(
                    "object"
                );

            if (!oContext) {
                return;
            }

            var oReviewer =
                oContext.getObject();

            var oObjectModel =
                this.getView().getModel("object");

            var sCurrentReviewerUpi =
                String(
                    oObjectModel.getProperty(
                        "/reviewer"
                    ) || ""
                )
                    .trim()
                    .toLowerCase();

            var sNewReviewerUpi =
                String(
                    oReviewer.upi || ""
                )
                    .trim()
                    .toLowerCase();

            if (
                sCurrentReviewerUpi &&
                sCurrentReviewerUpi ===
                sNewReviewerUpi
            ) {
                MessageBox.error(
                    "Select a different Reviewer."
                );

                return;
            }

            oObjectModel.setProperty(
                "/selectedReviewerUpi",
                oReviewer.upi
            );

            oObjectModel.setProperty(
                "/selectedReviewerName",
                oReviewer.name
            );

            this._clearChangeReviewerFilter();
            this._openReviewerChangeReasonDialog();
        },

        _openReviewerChangeReasonDialog: function () {
            var oObjectModel =
                this.getView().getModel("object");

            if (!this._oReviewerChangeReasonDialog) {
                this._oReviewerChangeReasonDialog =
                    new Dialog({
                        title:
                            "Change Reviewer",

                        contentWidth:
                            "32rem",

                        content: [
                            new Label({
                                text:
                                    "New Reviewer",
                                design:
                                    "Bold"
                            }).addStyleClass(
                                "sapUiSmallMargin"
                            ),

                            new sap.m.Input({
                                value:
                                    "{object>/selectedReviewerName}",
                                editable:
                                    false,
                                width:
                                    "calc(100% - 2rem)"
                            }).addStyleClass(
                                "sapUiSmallMarginBegin sapUiSmallMarginEnd"
                            ),

                            new Label({
                                text:
                                    "Reason for Reviewer Change",
                                required:
                                    true,
                                design:
                                    "Bold"
                            }).addStyleClass(
                                "sapUiSmallMargin"
                            ),

                            new TextArea({
                                value:
                                    "{object>/reviewerChangeReason}",
                                placeholder:
                                    "Enter the reason for changing the Reviewer",
                                rows:
                                    4,
                                width:
                                    "calc(100% - 2rem)"
                            }).addStyleClass(
                                "sapUiSmallMarginBegin sapUiSmallMarginEnd sapUiSmallMarginBottom"
                            )
                        ],

                        beginButton:
                            new Button({
                                text:
                                    "Submit",
                                type:
                                    "Emphasized",

                                press:
                                    this
                                        .onSubmitChangeReviewer
                                        .bind(this)
                            }),

                        endButton:
                            new Button({
                                text:
                                    "Cancel",

                                press: function () {
                                    this
                                        ._oReviewerChangeReasonDialog
                                        .close();
                                }.bind(this)
                            })
                    });

                this._oReviewerChangeReasonDialog
                    .setModel(
                        oObjectModel,
                        "object"
                    );

                this.getView().addDependent(
                    this._oReviewerChangeReasonDialog
                );
            }

            this._oReviewerChangeReasonDialog.open();
        },

        onSubmitChangeReviewer: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var bCanChangeReviewer =
                Boolean(
                    oObjectModel.getProperty(
                        "/authorization/capabilities/changeReviewer"
                    )
                );

            if (!bCanChangeReviewer) {
                MessageBox.error(
                    "You are not authorized to change the Reviewer."
                );

                return;
            }

            var nInspectionId =
                Number(
                    oObjectModel.getProperty(
                        "/inspectionId"
                    )
                );

            var sReviewerUpi =
                String(
                    oObjectModel.getProperty(
                        "/selectedReviewerUpi"
                    ) || ""
                ).trim();

            var sReviewerName =
                String(
                    oObjectModel.getProperty(
                        "/selectedReviewerName"
                    ) || ""
                ).trim();

            var sReason =
                String(
                    oObjectModel.getProperty(
                        "/reviewerChangeReason"
                    ) || ""
                ).trim();

            if (
                !Number.isInteger(nInspectionId) ||
                nInspectionId <= 0
            ) {
                MessageBox.error(
                    "A valid Inspection ID is required."
                );

                return;
            }

            if (!sReviewerUpi) {
                MessageBox.error(
                    "Select the new Reviewer."
                );

                return;
            }

            if (!sReason) {
                MessageBox.error(
                    "Reason for Reviewer Change is required."
                );

                return;
            }

            var oRequestBody = {
                PAYLOAD:
                    JSON.stringify({
                        InspectionDetails: {
                            INSID:
                                nInspectionId,

                            REVID:
                                sReviewerUpi,

                            NOTNN:
                                sReason
                        }
                    })
            };

            console.log(
                "CHANGE REVIEWER REQUEST",
                {
                    endpoint:
                        "/P8nK4xVm2Qr7Ls9T",

                    requestBody:
                        oRequestBody,

                    parsedPayload:
                        JSON.parse(
                            oRequestBody.PAYLOAD
                        )
                }
            );

            oObjectModel.setProperty(
                "/busy",
                true
            );

            var oAdminModel =
                this._getAdminServiceModel();

            oAdminModel.create(
                "/P8nK4xVm2Qr7Ls9T",
                oRequestBody,
                {
                    // var oCommonModel =
                    //     this.getOwnerComponent().getModel(
                    //         "oCommonServiceModel"
                    //     );

                    // if (!oCommonModel) {
                    //     oObjectModel.setProperty(
                    //         "/busy",
                    //         false
                    //     );

                    //     MessageBox.error(
                    //         "Common inspection service is unavailable."
                    //     );

                    //     return;
                    // }

                    // oCommonModel.create(
                    // "/P8nK4xVm2Qr7Ls9T",
                    // oRequestBody,
                    // {
                    success: function (oData) {
                        oObjectModel.setProperty(
                            "/busy",
                            false
                        );

                        var oResult =
                            this._parseActionResponse(
                                oData,
                                [
                                    "P8nK4xVm2Qr7Ls9T"
                                ]
                            );

                        oObjectModel.setProperty(
                            "/reviewer",
                            sReviewerUpi
                        );

                        oObjectModel.setProperty(
                            "/reviewerName",
                            sReviewerName
                        );

                        if (
                            this
                                ._oReviewerChangeReasonDialog
                        ) {
                            this
                                ._oReviewerChangeReasonDialog
                                .close();
                        }

                        this._loadSummaryList(
                            String(nInspectionId)
                        );

                        this._loadInspectionChangeHistory(
                            String(nInspectionId)
                        );

                        this._reloadInspectionAuthorization(
                            String(nInspectionId)
                        );

                        MessageBox.success(
                            oResult.Message ||
                            "Reviewer changed successfully."
                        );
                    }.bind(this),

                    error: function (oError) {
                        oObjectModel.setProperty(
                            "/busy",
                            false
                        );

                        console.error(
                            "CHANGE REVIEWER FAILED",
                            {
                                endpoint:
                                    "/P8nK4xVm2Qr7Ls9T",

                                requestBody:
                                    oRequestBody,

                                error:
                                    oError,

                                responseText:
                                    oError &&
                                    oError.responseText
                            }
                        );

                        MessageBox.error(
                            "Failed to change the Reviewer."
                        );
                    }
                }
            );
        },

        _getAdminServiceModel: function () {
            var oComponent =
                this.getOwnerComponent();

            var oAdminModel =
                oComponent.getModel(
                    "oAdminInspectionServiceModel"
                );

            if (oAdminModel) {
                return oAdminModel;
            }

            var sAdminServiceUrl =
                "/odata/v2/" +
                "insadmx4v8n1c5t3w6z0j4y8p2h7sda/";

            if (
                !window.location.host.includes(
                    "applicationstudio"
                )
            ) {
                sAdminServiceUrl =
                    jQuery.sap.getModulePath(
                        "sls/wbg/ins/slsinswbginsptlall"
                    ) +
                    sAdminServiceUrl;
            }

            oAdminModel =
                new ODataModel(
                    sAdminServiceUrl,
                    {
                        useBatch: false,
                        defaultBindingMode: "TwoWay"
                    }
                );

            oComponent.setModel(
                oAdminModel,
                "oAdminInspectionServiceModel"
            );

            console.log(
                "ADMIN INSPECTION SERVICE INITIALIZED",
                {
                    serviceUrl: sAdminServiceUrl
                }
            );

            return oAdminModel;
        },

        _openChangeReviewerSelectionDialog: function () {
            var oObjectModel =
                this.getView().getModel("object");

            if (!this._oChangeReviewerSelectionDialog) {
                this._oChangeReviewerSelectionDialog =
                    new SelectDialog({
                        title: "New Reviewer",

                        noDataText:
                            "No Reviewers found",

                        rememberSelections: false,

                        multiSelect: false,

                        growing: true,

                        growingThreshold: 30,

                        search:
                            this
                                .onChangeReviewerSearch
                                .bind(this),

                        liveChange:
                            this
                                .onChangeReviewerSearch
                                .bind(this),

                        confirm:
                            this
                                .onChangeReviewerSelected
                                .bind(this),

                        cancel: function () {
                            this._clearChangeReviewerFilter();
                        }.bind(this),

                        items: {
                            path:
                                "object>/reviewers",

                            templateShareable:
                                false,

                            template:
                                new StandardListItem({
                                    title:
                                        "{object>name}",

                                    description: {
                                        parts: [
                                            {
                                                path:
                                                    "object>upi"
                                            },
                                            {
                                                path:
                                                    "object>email"
                                            }
                                        ],

                                        formatter: function (
                                            sUpi,
                                            sEmail
                                        ) {
                                            return [
                                                sUpi,
                                                sEmail
                                            ]
                                                .filter(Boolean)
                                                .join(" | ");
                                        }
                                    },

                                    info:
                                        "{object>jobTitle}",

                                    type:
                                        "Active"
                                })
                        }
                    });

                this._oChangeReviewerSelectionDialog.addStyleClass("centeredSelectDialogTitle");

                this._oChangeReviewerSelectionDialog
                    .setModel(
                        oObjectModel,
                        "object"
                    );

                this.getView().addDependent(
                    this._oChangeReviewerSelectionDialog
                );
            }

            this._oChangeReviewerSelectionDialog.open();
        },

        onReviewerAction: function () {
            var oObjectModel = this.getView().getModel("object");

            var bCanChangeReviewer = Boolean(
                oObjectModel.getProperty(
                    "/authorization/capabilities/changeReviewer"
                )
            );

            var bCanAssignReviewer = Boolean(
                oObjectModel.getProperty(
                    "/authorization/capabilities/assignReviewer"
                )
            );

            // Admin - Under Review
            if (bCanChangeReviewer) {
                this.onOpenChangeReviewer();
                return;
            }

            // Coordinator - Assign Reviewer
            if (bCanAssignReviewer) {
                this.onOpenReviewerValueHelp();
                return;
            }

            MessageBox.error(
                "You are not authorized to assign or reassign the Reviewer."
            );
        },

        onOpenChangeReviewer: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var bCanChangeReviewer =
                Boolean(
                    oObjectModel.getProperty(
                        "/authorization/capabilities/changeReviewer"
                    )
                );

            if (!bCanChangeReviewer) {
                MessageBox.error(
                    "Change Reviewer is available only to Admin while the inspection is Under Review."
                );

                return;
            }

            /*
             * Clear only the pending replacement selection.
             * Keep /reviewer and /reviewerName unchanged until
             * the backend successfully changes the Reviewer.
             */
            oObjectModel.setProperty(
                "/selectedReviewerUpi",
                ""
            );

            oObjectModel.setProperty(
                "/selectedReviewerName",
                ""
            );

            oObjectModel.setProperty(
                "/reviewerChangeReason",
                ""
            );

            this._loadReviewers()
                .then(function () {
                    this._openChangeReviewerSelectionDialog();
                }.bind(this))
                .catch(function (oError) {
                    console.error(
                        "Unable to load Reviewer list:",
                        oError
                    );

                    MessageBox.error(
                        "Unable to load the Reviewer list."
                    );
                });
        },

        _resolveReviewerName: function (sReviewerUpi) {
            var oObjectModel =
                this.getView().getModel("object");

            var sNormalizedUpi =
                String(sReviewerUpi || "")
                    .trim()
                    .toLowerCase();

            if (!sNormalizedUpi) {
                oObjectModel.setProperty(
                    "/reviewerName",
                    ""
                );

                return Promise.resolve("");
            }

            return this._loadReviewers()
                .then(function (aReviewers) {
                    var oReviewer =
                        (aReviewers || []).find(
                            function (oEntry) {
                                return String(
                                    oEntry.upi || ""
                                )
                                    .trim()
                                    .toLowerCase() ===
                                    sNormalizedUpi;
                            }
                        );

                    var sReviewerName =
                        oReviewer
                            ? (
                                oReviewer.name ||
                                oReviewer.upi
                            )
                            : sReviewerUpi;

                    oObjectModel.setProperty(
                        "/reviewerName",
                        sReviewerName
                    );

                    /*
                    * Keep the selected values synchronized
                    * for Admin Change Reviewer and Coordinator
                    * assignment controls.
                    */
                    oObjectModel.setProperty(
                        "/selectedReviewerUpi",
                        sReviewerUpi
                    );

                    oObjectModel.setProperty(
                        "/selectedReviewerName",
                        sReviewerName
                    );

                    return sReviewerName;
                });
        },

        onCompleteReview: function () {
            var oModel =
                this.getView().getModel("object");

            var bCanCompleteReview = Boolean(
                oModel.getProperty(
                    "/authorization/capabilities/reviewComplete"
                )
            );

            if (!bCanCompleteReview) {
                MessageBox.error(
                    "Complete Review is available only to the assigned Reviewer for an inspection opened from Under Review."
                );

                return;
            }

            var sInspectionId = String(
                oModel.getProperty(
                    "/inspectionId"
                ) || ""
            ).trim();

            if (
                !sInspectionId ||
                !/^\d+$/.test(sInspectionId)
            ) {
                MessageBox.error(
                    "A valid Inspection ID is required."
                );

                return;
            }
            var that = this;

            MessageBox.confirm("Complete the review for this inspection?", {
                title: "Complete Review",
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.OK) {
                        return;
                    }
                    var oPayload = {
                        InspectionDetails: Object.assign({ INSID: Number(sInspectionId) }, that._getActionTimestamp())
                    };
                    var oODataModel = that.getOwnerComponent().getModel();
                    oODataModel.create("/J5xN8qVm2Kr7Lp9T", { PAYLOAD: JSON.stringify(oPayload) }, {
                        success: function (oData) {
                            var oResult = that._parseActionResponse(oData, ["J5xN8qVm2Kr7Lp9T", "R4mK9vXp3Qs8Ln2W"]);
                            oModel.setProperty("/status", "Review Complete");
                            that._loadSummaryList(String(sInspectionId));
                            that._reloadInspectionAuthorization(String(sInspectionId));
                        },
                        error: function (oError) {
                            console.error("Complete review failed:", oError);
                            MessageBox.error("Failed to complete the review. Please try again.");
                        }
                    });
                }
            });
        },

        onEditRequest: function () {
            var oModel =
                this.getView().getModel("object");

            var bCanRequestEdit = Boolean(
                oModel.getProperty(
                    "/authorization/capabilities/editRequested"
                )
            );

            if (!bCanRequestEdit) {
                MessageBox.error(
                    "Edit Request is available only to the assigned Reviewer for an inspection opened from Under Review."
                );

                return;
            }

            var sInspectionId = String(
                oModel.getProperty(
                    "/inspectionId"
                ) || ""
            ).trim();

            if (
                !sInspectionId ||
                !/^\d+$/.test(sInspectionId)
            ) {
                MessageBox.error(
                    "A valid Inspection ID is required."
                );

                return;
            }

            var that = this;
            var oComment = new TextArea({ rows: 5, width: "100%", placeholder: "Reason for edit request" });
            var oDialog = new Dialog({
                title: "Request Edit",
                content: [new Label({ text: "Reason", required: true }), oComment],
                beginButton: new Button({
                    text: "Submit",
                    type: "Emphasized",
                    press: function () {
                        var sComment = oComment.getValue().trim();
                        if (!sComment) {
                            oComment.setValueState("Error");
                            oComment.setValueStateText("Reason is required.");
                            return;
                        }
                        var sInspectionId = oModel.getProperty("/inspectionId") || "";
                        var oPayload = {
                            InspectionDetails: Object.assign({ INSID: Number(sInspectionId), ERCOM: sComment }, that._getActionTimestamp())
                        };
                        console.log(
                            "EDIT REQUEST PAYLOAD",
                            {
                                PAYLOAD:
                                    JSON.stringify(oPayload)
                            }
                        );

                        var oODataModel =
                            that.getOwnerComponent().getModel();

                        oModel.setProperty(
                            "/busy",
                            true
                        );

                        oODataModel.create(
                            "/R4mK9vXp3Qs8Ln2W",
                            {
                                PAYLOAD:
                                    JSON.stringify(oPayload)
                            },
                            {
                                success: function (oData) {
                                    oModel.setProperty(
                                        "/busy",
                                        false
                                    );

                                    var oResult =
                                        that._parseActionResponse(
                                            oData,
                                            [
                                                "R4mK9vXp3Qs8Ln2W"
                                            ]
                                        );

                                    oModel.setProperty(
                                        "/status",
                                        "Edit Requested"
                                    );

                                    oModel.setProperty(
                                        "/editRequestComment",
                                        sComment
                                    );

                                    oDialog.close();
                                    oDialog.destroy();

                                    MessageBox.success(
                                        oResult.Message ||
                                        "Edit request submitted successfully."
                                    );

                                    that._loadSummaryList(
                                        String(sInspectionId)
                                    );

                                    that._reloadInspectionAuthorization(
                                        String(sInspectionId)
                                    );
                                },

                                error: function (oError) {
                                    oModel.setProperty(
                                        "/busy",
                                        false
                                    );

                                    console.error(
                                        "Edit request failed:",
                                        oError
                                    );

                                    console.error(
                                        "Edit request response:",
                                        oError &&
                                        oError.responseText
                                    );

                                    MessageBox.error(
                                        "Failed to request an edit. Please try again."
                                    );
                                }
                            }
                        );
                    }
                }),
                endButton: new Button({ text: "Cancel", press: function () { oDialog.close(); oDialog.destroy(); } })
            });
            oDialog.open();
        },

        _normalizeDateOnly: function (vDate) {
            if (
                vDate === null ||
                vDate === undefined ||
                vDate === ""
            ) {
                return "";
            }

            /*
             * OData V2 can deserialize a date into a
             * JavaScript Date object. Use UTC components
             * to prevent the Toronto timezone from moving
             * the date back by one day.
             */
            if (vDate instanceof Date) {
                if (isNaN(vDate.getTime())) {
                    return "";
                }

                return [
                    String(vDate.getUTCFullYear()),
                    String(
                        vDate.getUTCMonth() + 1
                    ).padStart(2, "0"),
                    String(
                        vDate.getUTCDate()
                    ).padStart(2, "0")
                ].join("-");
            }

            var sDate = String(vDate).trim();

            /*
             * OData V2 /Date(...)/ value.
             */
            var aODataMatch =
                /\/Date\((-?\d+)(?:[+-]\d+)?\)\//
                    .exec(sDate);

            if (aODataMatch) {
                var oUtcDate =
                    new Date(Number(aODataMatch[1]));

                if (isNaN(oUtcDate.getTime())) {
                    return "";
                }

                return [
                    String(oUtcDate.getUTCFullYear()),
                    String(
                        oUtcDate.getUTCMonth() + 1
                    ).padStart(2, "0"),
                    String(
                        oUtcDate.getUTCDate()
                    ).padStart(2, "0")
                ].join("-");
            }

            /*
             * ISO date or datetime.
             */
            var aIsoMatch =
                /^(\d{4})-(\d{2})-(\d{2})/
                    .exec(sDate);

            if (aIsoMatch) {
                return (
                    aIsoMatch[1] +
                    "-" +
                    aIsoMatch[2] +
                    "-" +
                    aIsoMatch[3]
                );
            }

            /*
             * Existing MM/dd/yyyy display value.
             */
            var aDisplayMatch =
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
                    .exec(sDate);

            if (aDisplayMatch) {
                return (
                    aDisplayMatch[3] +
                    "-" +
                    aDisplayMatch[1].padStart(2, "0") +
                    "-" +
                    aDisplayMatch[2].padStart(2, "0")
                );
            }

            return "";
        },

        _formatDateOnlyDisplay: function (vDate) {
            var sIsoDate =
                this._normalizeDateOnly(vDate);

            var aMatch =
                /^(\d{4})-(\d{2})-(\d{2})$/
                    .exec(sIsoDate);

            if (!aMatch) {
                return "";
            }

            return (
                aMatch[2] +
                "/" +
                aMatch[3] +
                "/" +
                aMatch[1]
            );
        },

        _setObjectControlValidation: function (
            sControlId,
            bValid,
            sMessage
        ) {
            var oControl =
                this.byId(sControlId);

            if (
                oControl &&
                oControl.setValueState
            ) {
                oControl.setValueState(
                    bValid
                        ? "None"
                        : "Error"
                );

                if (oControl.setValueStateText) {
                    oControl.setValueStateText(
                        bValid
                            ? ""
                            : sMessage
                    );
                }
            }

            return bValid;
        },

        _isObjectValuePresent: function (vValue) {
            if (
                vValue === null ||
                vValue === undefined
            ) {
                return false;
            }

            if (
                typeof vValue === "string" &&
                !vValue.trim()
            ) {
                return false;
            }

            return true;
        },

        _validateInspectionDetailsUpdate: function () {
            var oModel =
                this.getView().getModel("object");

            var oData =
                oModel.getData() || {};

            var bValid = true;

            /*
            * Clear existing states first.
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
                "/validation/dueDateState",
                "None"
            );

            oModel.setProperty(
                "/validation/dueDateText",
                ""
            );

            /*
            * Inspection Type.
            */
            if (
                oData.inspectionTypeCode === null ||
                oData.inspectionTypeCode === undefined ||
                String(
                    oData.inspectionTypeCode
                ).trim() === ""
            ) {
                oModel.setProperty(
                    "/validation/inspectionTypeState",
                    "Error"
                );

                oModel.setProperty(
                    "/validation/inspectionTypeText",
                    "Inspection Type is required."
                );

                bValid = false;
            }

            /*
            * Building Code must have both the selected
            * master ID and display code.
            */
            if (
                oData.buildingId === null ||
                oData.buildingId === undefined ||
                String(oData.buildingId).trim() === "" ||
                !String(
                    oData.buildingCode || ""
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

                bValid = false;
            }

            /*
            * Inspection Objectives.
            */
            if (
                !String(
                    oData.objectives || ""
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

                bValid = false;
            }

            /*
            * Inspection Date.
            */
            var oInspectionDatePicker =
                this.byId(
                    "objectInspectionDatePicker"
                );

            var bInspectionDateValid =
                Boolean(
                    oInspectionDatePicker &&
                    oInspectionDatePicker.getValue() &&
                    oInspectionDatePicker.isValidValue() &&
                    oInspectionDatePicker.getDateValue()
                );

            if (!bInspectionDateValid) {
                oModel.setProperty(
                    "/validation/inspectionDateState",
                    "Error"
                );

                oModel.setProperty(
                    "/validation/inspectionDateText",
                    "Select a valid Inspection Date."
                );

                bValid = false;
            }

            /*
            * Due Date.
            */
            var oDueDatePicker =
                this.byId(
                    "objectDueDatePicker"
                );

            var bDueDateValid =
                Boolean(
                    oDueDatePicker &&
                    oDueDatePicker.getValue() &&
                    oDueDatePicker.isValidValue() &&
                    oDueDatePicker.getDateValue()
                );

            if (!bDueDateValid) {
                oModel.setProperty(
                    "/validation/dueDateState",
                    "Error"
                );

                oModel.setProperty(
                    "/validation/dueDateText",
                    "Select a valid Due Date."
                );

                bValid = false;
            }

            /*
            * Date-range validation.
            */
            if (
                bInspectionDateValid &&
                bDueDateValid
            ) {
                var oInspectionDate =
                    oInspectionDatePicker
                        .getDateValue();

                var oDueDate =
                    oDueDatePicker
                        .getDateValue();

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

                    bValid = false;
                }
            }

            /*
            * Force all bound validation properties
            * to update before opening MessageBox.
            */
            oModel.updateBindings(true);

            return bValid;
        },

        onObjectObjectivesChange: function () {
            var oModel =
                this.getView().getModel("object");

            var sObjectives = String(
                oModel.getProperty(
                    "/objectives"
                ) || ""
            ).trim();

            oModel.setProperty(
                "/validation/objectivesState",
                sObjectives
                    ? "None"
                    : "Error"
            );

            oModel.setProperty(
                "/validation/objectivesText",
                sObjectives
                    ? ""
                    : "Inspection Objectives are required."
            );
        },

        onObjectInspectionDateChange: function (
            oEvent
        ) {
            var oDatePicker =
                oEvent.getSource();

            var oModel =
                this.getView().getModel("object");

            var bValid =
                Boolean(
                    oDatePicker.getValue() &&
                    oDatePicker.isValidValue() &&
                    oDatePicker.getDateValue()
                );

            oModel.setProperty(
                "/validation/inspectionDateState",
                bValid ? "None" : "Error"
            );

            oModel.setProperty(
                "/validation/inspectionDateText",
                bValid
                    ? ""
                    : "Select a valid Inspection Date."
            );

            if (bValid) {
                oModel.setProperty(
                    "/inspectionDate",
                    this._formatDateOnlyDisplay(
                        oDatePicker.getValue()
                    )
                );
            }
        },
        _clearChangeReviewerFilter: function () {
            if (!this._oChangeReviewerSelectionDialog) {
                return;
            }

            var oItemsBinding =
                this._oChangeReviewerSelectionDialog
                    .getBinding("items");

            if (oItemsBinding) {
                oItemsBinding.filter([]);
            }
        },

        onObjectDueDateChange: function (
            oEvent
        ) {
            var oDatePicker =
                oEvent.getSource();

            var oModel =
                this.getView().getModel("object");

            var bValid =
                Boolean(
                    oDatePicker.getValue() &&
                    oDatePicker.isValidValue() &&
                    oDatePicker.getDateValue()
                );

            oModel.setProperty(
                "/validation/dueDateState",
                bValid ? "None" : "Error"
            );

            oModel.setProperty(
                "/validation/dueDateText",
                bValid
                    ? ""
                    : "Select a valid Due Date."
            );

            if (bValid) {
                oModel.setProperty(
                    "/dueDate",
                    this._formatDateOnlyDisplay(
                        oDatePicker.getValue()
                    )
                );
            }
        },
        onSubmitInspectionDetails: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var bCanEdit =
                Boolean(
                    oObjectModel.getProperty(
                        "/authorization/capabilities/editDetails"
                    )
                );

            if (!bCanEdit) {
                MessageBox.error(
                    "You are not authorized to edit this inspection."
                );
                return;
            }

            if (
                !this._validateInspectionDetailsUpdate()
            ) {
                MessageBox.error(
                    "Please complete all mandatory fields and correct the highlighted values."
                );

                return;
            }

            var oPayload;

            try {
                oPayload =
                    this._buildInspectionDetailsUpdatePayload();
            } catch (oError) {
                console.error(
                    "UPDATE INSPECTION ID ERROR",
                    {
                        modelInspectionId:
                            oObjectModel.getProperty(
                                "/inspectionId"
                            ),

                        preservedInspectionId:
                            this._sCurrentInspectionId,

                        inspectionNumber:
                            oObjectModel.getProperty(
                                "/inspectionNumber"
                            ),

                        error:
                            oError
                    }
                );

                MessageBox.error(
                    oError.message ||
                    "The existing Inspection ID is missing."
                );

                return;
            }

            var oDetails =
                oPayload.InspectionDetails;

            var aMissingPayloadFields = [];

            [
                {
                    key: "INSID",
                    label: "Inspection ID"
                },
                {
                    key: "INSTY",
                    label: "Inspection Type"
                },
                {
                    key: "BULID",
                    label: "Building"
                },
                {
                    key: "ASNTY",
                    label: "Assignment Type"
                },
                {
                    key: "SDUPI",
                    label: "Assigned HSD Inspector"
                },
                {
                    key: "INSDT",
                    label: "Inspection Date"
                },
                {
                    key: "DUEDT",
                    label: "Due Date"
                },
                {
                    key: "INOBJ",
                    label: "Inspection Objectives"
                }
            ].forEach(function (oRule) {
                var vValue =
                    oDetails[oRule.key];

                var bPresent =
                    !(
                        vValue === null ||
                        vValue === undefined ||
                        (
                            typeof vValue === "string" &&
                            !vValue.trim()
                        )
                    );

                if (!bPresent) {
                    aMissingPayloadFields.push(
                        oRule.label
                    );
                }
            });

            if (
                Number(oDetails.ASNTY) === 0 &&
                !oDetails.SFUPI
            ) {
                aMissingPayloadFields.push(
                    "Assigned HSFP Inspector"
                );
            }

            if (aMissingPayloadFields.length) {
                console.error(
                    "UPDATE PAYLOAD REQUIRED FIELDS MISSING",
                    {
                        missing:
                            aMissingPayloadFields,

                        payload:
                            oPayload
                    }
                );

                MessageBox.error(
                    "Missing required fields: " +
                    aMissingPayloadFields.join(", ")
                );

                return;
            }

            if (
                !Number.isInteger(
                    Number(oDetails.INSID)
                ) ||
                Number(oDetails.INSID) <= 0
            ) {
                MessageBox.error(
                    "Update stopped because the existing " +
                    "Inspection ID is missing."
                );

                return;
            }
            if (
                !oDetails.INSID ||
                !oDetails.INSDT ||
                !oDetails.DUEDT
            ) {
                MessageBox.error(
                    "Inspection ID, Inspection Date, and Due Date are required."
                );
                return;
            }

            if (
                oDetails.DUEDT <
                oDetails.INSDT
            ) {
                MessageBox.error(
                    "Due Date cannot be earlier than Inspection Date."
                );
                return;
            }

            var oRequestBody = {
                PAYLOAD:
                    JSON.stringify(oPayload)
            };

            console.log(
                "UPDATE INSPECTION DETAILS REQUEST",
                {
                    endpoint:
                        "/uN3qH6Xv1Ly8Tk5F",

                    requestBody:
                        oRequestBody,

                    parsedPayload:
                        oPayload
                }
            );

            var oODataModel =
                this.getOwnerComponent().getModel();

            oObjectModel.setProperty(
                "/busy",
                true
            );

            oODataModel.create(
                "/uN3qH6Xv1Ly8Tk5F",
                oRequestBody,
                {
                    success: function (oData) {
                        oObjectModel.setProperty(
                            "/busy",
                            false
                        );

                        console.log(
                            "UPDATE INSPECTION DETAILS RESPONSE",
                            oData
                        );

                        var oResult =
                            this._parseActionResponse(
                                oData,
                                [
                                    "uN3qH6Xv1Ly8Tk5F"
                                ]
                            );

                        /*
                        * Preserve the existing inspection identity.
                        * The update operation must not replace the
                        * number with a newly generated number.
                        */
                        if (oResult.InspectionId) {
                            oObjectModel.setProperty(
                                "/inspectionId",
                                Number(
                                    oResult.InspectionId
                                )
                            );

                            this._sCurrentInspectionId =
                                String(
                                    oResult.InspectionId
                                );
                        }

                        if (oResult.InspectionNumber) {
                            oObjectModel.setProperty(
                                "/inspectionNumber",
                                oResult.InspectionNumber
                            );
                        }

                        this._oOriginalInspectionDetails =
                            JSON.parse(
                                JSON.stringify(
                                    oObjectModel.getData()
                                )
                            );

                        this._loadSummaryList(
                            String(
                                oObjectModel.getProperty(
                                    "/inspectionId"
                                )
                            )
                        );

                        // this._loadSummaryList(
                        //     sUpdatedInspectionId
                        // );

                        this._loadInspectionChangeHistory(
                            String(
                                oObjectModel.getProperty(
                                    "/inspectionId"
                                )
                            )
                        );

                        MessageBox.success(
                            oResult.Message ||
                            "Inspection details updated successfully."
                        );
                    }.bind(this),

                    error: function (oError) {
                        oObjectModel.setProperty(
                            "/busy",
                            false
                        );

                        console.error(
                            "UPDATE INSPECTION DETAILS FAILED",
                            {
                                endpoint:
                                    "/uN3qH6Xv1Ly8Tk5F",

                                requestBody:
                                    oRequestBody,

                                error:
                                    oError,

                                responseText:
                                    oError &&
                                    oError.responseText
                            }
                        );

                        MessageBox.error(
                            "Failed to update Inspection Details."
                        );
                    }
                }
            );
            console.log(
                "UPDATE EXISTING INSPECTION CHECK",
                {
                    modelInspectionId:
                        oObjectModel.getProperty(
                            "/inspectionId"
                        ),

                    preservedInspectionId:
                        this._sCurrentInspectionId,

                    inspectionNumber:
                        oObjectModel.getProperty(
                            "/inspectionNumber"
                        ),

                    payloadInspectionId:
                        oDetails.INSID
                }
            );
        },

        onExit: function () {
            if (this._oReviewerDialog) {
                this._oReviewerDialog.destroy();
                this._oReviewerDialog = null;
            }

            if (this._oObjectBuildingDialog) {
                this._oObjectBuildingDialog.destroy();
                this._oObjectBuildingDialog = null;
            }

            if (
                this._oChangeReviewerSelectionDialog
            ) {
                this
                    ._oChangeReviewerSelectionDialog
                    .destroy();

                this._oChangeReviewerSelectionDialog =
                    null;
            }

            if (
                this._oReviewerChangeReasonDialog
            ) {
                this
                    ._oReviewerChangeReasonDialog
                    .destroy();

                this._oReviewerChangeReasonDialog =
                    null;
            }

            this._reviewersPromise = null;
        },

        _reloadInspectionAuthorization: function (sInspectionId) {
            var oModel = this.getView().getModel("object");
            var oODataModel = this.getOwnerComponent().getModel();

            if (!oModel || !oODataModel || !sInspectionId) {
                return;
            }

            oODataModel.read(
                "/Cp7Rt3Nk8Xv2Ls5F(" + sInspectionId + ")",
                {
                    urlParameters: {
                        "$expand": "Zd8Kq3Mv7Xp2Ls9R"
                    },

                    success: function (oFresh) {
                        if (!oFresh) {
                            return;
                        }

                        oModel.setProperty(
                            "/status",
                            oFresh.INS_STATUS ||
                            oModel.getProperty("/status")
                        );

                        oModel.setProperty(
                            "/statusCode",
                            oFresh.STATS
                        );

                        oModel.setProperty(
                            "/reviewer",
                            oFresh.REVID ||
                            oModel.getProperty("/reviewer") ||
                            ""
                        );

                        var aCoordinatorRows =
                            oFresh.Zd8Kq3Mv7Xp2Ls9R &&
                                Array.isArray(
                                    oFresh.Zd8Kq3Mv7Xp2Ls9R.results
                                )
                                ? oFresh.Zd8Kq3Mv7Xp2Ls9R.results
                                : [];

                        this.applyInspectionAuthorization(
                            oModel,
                            oModel.getData(),
                            aCoordinatorRows
                        );

                    }.bind(this),

                    error: function (oError) {
                        console.error(
                            "Failed to reload inspection authorization:",
                            oError
                        );
                    }
                }
            );
        },
    }));
});