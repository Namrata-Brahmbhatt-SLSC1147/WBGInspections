sap.ui.define([
    "sap/ui/model/json/JSONModel"
], function (JSONModel) {
    "use strict";

    return {

        /**
         * Converts any UPI value into a consistent comparison format.
         *
         * @param {string|number} vUpi User UPI
         * @returns {string} Normalized UPI
         */
        normalizeUpi: function (vUpi) {
            return String(vUpi || "")
                .trim()
                .toLowerCase();
        },


        /**
         * Converts the backend UInt8 role flag into a Boolean.
         *
         * Backend returns:
         * 1 = true
         * 0 = false
         *
         * @param {*} vFlag Backend role flag
         * @returns {boolean} True when backend flag is 1
         */
        isRoleFlagEnabled: function (vFlag) {
            return Number(vFlag || 0) === 1;
        },


        /**
         * Returns the current session user's UPI.
         *
         * Priority:
         * 1. Worklist model
         * 2. Global model currentUserUpi
         * 3. Global model currentUser.STAFFUPI
         * 4. FLP user as fallback
         *
         * @returns {string} Current user's normalized UPI
         */
        getCurrentUserUpi: function () {
            var oView = this.getView();
            var oWorklistModel =
                oView &&
                oView.getModel("worklist");

            var sWorklistUpi =
                oWorklistModel &&
                oWorklistModel.getProperty(
                    "/ui/currentUserUpi"
                );

            if (sWorklistUpi) {
                return this.normalizeUpi(sWorklistUpi);
            }

            var oComponent = this.getOwnerComponent
                ? this.getOwnerComponent()
                : null;

            var oGlobalModel = oComponent
                ? oComponent.getModel("oGlobalModel")
                : null;

            var sGlobalUpi = oGlobalModel && (
                oGlobalModel.getProperty(
                    "/currentUserUpi"
                ) ||
                oGlobalModel.getProperty(
                    "/currentUser/STAFFUPI"
                )
            );

            if (sGlobalUpi) {
                return this.normalizeUpi(sGlobalUpi);
            }

            if (
                sap.ushell &&
                sap.ushell.Container &&
                sap.ushell.Container.getUser
            ) {
                var oUser =
                    sap.ushell.Container.getUser();

                var sUserId =
                    oUser &&
                        oUser.getId
                        ? oUser.getId()
                        : "";

                if (sUserId) {
                    return this.normalizeUpi(sUserId);
                }
            }

            return "";
        },


        /**
         * Returns Current Session User API data from oGlobalModel.
         *
         * @returns {object} Current user data
         */
        getCurrentSessionUser: function () {
            var oComponent = this.getOwnerComponent
                ? this.getOwnerComponent()
                : null;

            var oGlobalModel = oComponent
                ? oComponent.getModel("oGlobalModel")
                : null;

            return oGlobalModel
                ? (
                    oGlobalModel.getProperty(
                        "/currentUser"
                    ) || {}
                )
                : {};
        },


        /**
         * Returns the application selected through the semantic object.
         *
         * Examples:
         * HSD
         * HSFP
         * ADMIN
         *
         * @returns {string} Normalized application role
         */
        getApplicationRole: function () {
            var oComponent = this.getOwnerComponent
                ? this.getOwnerComponent()
                : null;

            var oGlobalModel = oComponent
                ? oComponent.getModel("oGlobalModel")
                : null;

            var sApplicationRole = oGlobalModel
                ? oGlobalModel.getProperty(
                    "/role/roleLabel"
                )
                : "";

            return String(sApplicationRole || "")
                .trim()
                .toUpperCase();
        },


        /**
         * Returns the active application and session-user role flags.
         *
         * Important:
         * The semantic object decides the application context.
         * The Current Session User API decides the permissions.
         *
         * @returns {object} Application and role information
         */
        getSessionRoleContext: function () {
            var oCurrentUser =
                this.getCurrentSessionUser();

            var sApplicationRole =
                this.getApplicationRole();

            var bHsdApplication =
                sApplicationRole === "HSD";

            var bHsfpApplication =
                sApplicationRole === "HSFP";

            var bAdminApplication =
                sApplicationRole === "ADMIN";

            return {
                applicationRole: sApplicationRole,

                applications: {
                    hsd: bHsdApplication,
                    hsfp: bHsfpApplication,
                    admin: bAdminApplication
                },

                sessionRoles: {
                    hsd: this.isRoleFlagEnabled(
                        oCurrentUser.IS_HSD
                    ),

                    hsfp: this.isRoleFlagEnabled(
                        oCurrentUser.IS_HSFP
                    ),

                    admin: this.isRoleFlagEnabled(
                        oCurrentUser.IS_ADMIN
                    ),

                    reviewer: this.isRoleFlagEnabled(
                        oCurrentUser.IS_REVIEWER
                    ),

                    coordinator: this.isRoleFlagEnabled(
                        oCurrentUser.IS_COORDINATOR
                    )
                },

                currentUser: oCurrentUser,

                currentUserUpi:
                    this.getCurrentUserUpi()
            };
        },


        /**
         * Calculates role and capability information for one inspection.
         *
         * @param {object} oInspection Inspection details
         * @param {object[]} aCoordinators Optional legacy parameter
         * @returns {object} Authorization object
         */
        deriveInspectionAuthorization: function (
            oInspection,
            aCoordinators
        ) {
            oInspection = oInspection || {};

            var oRoleContext =
                this.getSessionRoleContext();

            var sUserUpi =
                oRoleContext.currentUserUpi;

            var bHsdApplication =
                oRoleContext.applications.hsd;

            var bHsfpApplication =
                oRoleContext.applications.hsfp;

            var bAdminApplication =
                oRoleContext.applications.admin;

            var bSessionHsd =
                oRoleContext.sessionRoles.hsd;

            var bSessionHsfp =
                oRoleContext.sessionRoles.hsfp;

            var bSessionAdmin =
                oRoleContext.sessionRoles.admin;

            var bSessionReviewer =
                oRoleContext.sessionRoles.reviewer;

            var bSessionCoordinator =
                oRoleContext.sessionRoles.coordinator;


            /*
             * Inspection assignments
             */
            var sHsdUpi = this.normalizeUpi(
                oInspection.sdupi ||
                oInspection.SDUPI ||
                oInspection.HSD_STAFFUPI
            );

            var sHsfpUpi = this.normalizeUpi(
                oInspection.sfupi ||
                oInspection.SFUPI ||
                oInspection.HSFP_STAFFUPI
            );

            var sAdditionalHsdUpi = this.normalizeUpi(
                oInspection.additionalHsdUpi ||
                oInspection.AHUPI ||
                oInspection.ADDITIONAL_HSD_UPI
            );

            var sReviewerUpi = this.normalizeUpi(
                oInspection.reviewerUpi ||
                oInspection.reviewer ||
                oInspection.REVID ||
                oInspection.REVUPI
            );


            /*
             * Application-level roles
             *
             * HSFP UI must not appear merely because IS_HSFP = 1
             * while the semantic object points to the HSD application.
             */
            var bHsdApplicationUser =
                bHsdApplication &&
                bSessionHsd;

            var bHsfpApplicationUser =
                bHsfpApplication &&
                bSessionHsfp;

            var bAdminApplicationUser =
                bAdminApplication &&
                bSessionAdmin;

            var bReviewerApplicationUser =
                bHsdApplication &&
                bSessionReviewer;

            var bCoordinatorApplicationUser =
                bHsdApplication &&
                bSessionCoordinator;


            /*
             * Per-inspection assignment checks
             */
            var bAssignedHsd =
                Boolean(
                    sUserUpi &&
                    sHsdUpi &&
                    sUserUpi === sHsdUpi
                );

            var bAssignedAdditionalHsd =
                Boolean(
                    sUserUpi &&
                    sAdditionalHsdUpi &&
                    sUserUpi === sAdditionalHsdUpi
                );

            var bAssignedHsfp =
                Boolean(
                    sUserUpi &&
                    sHsfpUpi &&
                    sUserUpi === sHsfpUpi
                );

            var bAssignedReviewer =
                Boolean(
                    sUserUpi &&
                    sReviewerUpi &&
                    sUserUpi === sReviewerUpi
                );


            /*
             * Admin can access all inspections.
             *
             * For HSD, allow access when:
             * - the current user is assigned, or
             * - the record does not contain an HSD assignment yet.
             *
             * The final list-level access remains controlled by the
             * role-specific backend list API.
             */
            var bHsd =
                bHsdApplicationUser &&
                (
                    bAssignedHsd ||
                    bAssignedAdditionalHsd ||
                    !sHsdUpi
                );

            var bHsfp =
                bHsfpApplicationUser &&
                bAssignedHsfp;

            var sSourceSubToggle = String(
                oInspection.sourceSubToggle || ""
            )
                .trim()
                .toUpperCase();

            var bOpenedFromAssignReviewer =
                sSourceSubToggle ===
                "ASSIGN_REVIEWER";

            var bOpenedFromReadyForReview =
                sSourceSubToggle ===
                "READY_FOR_REVIEW";

            var bOpenedFromUnderReview =
                sSourceSubToggle ===
                "UNDER_REVIEW";

            // var bOpenedFromEditRequested =
            //     sSourceSubToggle ===
            //         "EDIT_REQUESTED";

            // var bOpenedFromReviewComplete =
            //     sSourceSubToggle ===
            //         "REVIEW_COMPLETE";

            /*
            * Coordinator:
            * Assign Reviewer workflow only.
            */
            var bCoordinator =
                bCoordinatorApplicationUser &&
                bOpenedFromAssignReviewer;


            /*
            * Admin:
            * Admin application and Admin session role.
            */

            var bAdmin =
                bSessionAdmin &&
                (
                    bAdminApplication ||
                    bOpenedFromUnderReview
                );
            /*
             * Inspection lifecycle
             */
            var sStatus = String(
                oInspection.status ||
                oInspection.INS_STATUS ||
                oInspection.STATX ||
                ""
            )
                .trim()
                .toLowerCase();

            var nStatusCode = Number(
                oInspection.statusCode !== undefined
                    ? oInspection.statusCode
                    : oInspection.STATS
            );

            var nChecklistStatus = Number(
                oInspection.checklistStatus !== undefined
                    ? oInspection.checklistStatus
                    : oInspection.CHKST
            );

            var bOpen =
                sStatus.indexOf("open") !== -1 ||
                sStatus.indexOf("created") !== -1;

            var bAssignReviewer =
                sStatus.indexOf("assign reviewer") !== -1 ||
                nStatusCode === 13;

            var bUnderReview =
                sStatus.indexOf(
                    "under review"
                ) !== -1 ||
                sStatus.indexOf(
                    "ready for review"
                ) !== -1 ||
                nStatusCode === 14;

            var bReviewer =
                !bAdmin &&
                bReviewerApplicationUser &&
                bAssignedReviewer &&
                bUnderReview;
            var bEditRequested =
                sStatus.indexOf("edit requested") !== -1 ||
                sStatus.indexOf("redo") !== -1;

            var bReviewComplete =
                sStatus.indexOf("review complete") !== -1 ||
                sStatus.indexOf("closed") !== -1 ||
                nStatusCode === 16;

            var bCanReassignReviewerStatus =
                bAssignReviewer ||
                bUnderReview ||
                bReviewComplete;

            var bChecklistFinalized =
                nChecklistStatus === 4;

            var bChecklistSubmitted =
                nChecklistStatus === 2 ||
                nChecklistStatus === 3;


            /*
             * Aggregate access
             */
            var bCanView =
                bHsd ||
                bHsfp ||
                bReviewer ||
                bCoordinator ||
                bAdmin;

            var bCanEditInspection =
                (
                    bHsdApplicationUser ||
                    bAdmin
                ) &&
                (
                    bOpen ||
                    bEditRequested
                );

            var bCanUploadAttachment =
                bAdmin ||
                bHsdApplicationUser ||
                bHsfp;

            var bCanDeleteAnyAttachment =
                bAdmin ||
                bHsd;

            var bCanDeleteOwnAttachment =
                bHsfp;


            return {
                applicationRole:
                    oRoleContext.applicationRole,

                currentUserUpi:
                    sUserUpi,

                roles: {
                    hsd: bHsd,
                    hsfp: bHsfp,
                    admin: bAdmin,
                    reviewer: bReviewer,
                    coordinator: bCoordinator
                },

                sessionRoles: {
                    hsd: bSessionHsd,
                    hsfp: bSessionHsfp,
                    admin: bSessionAdmin,
                    reviewer: bSessionReviewer,
                    coordinator: bSessionCoordinator
                },

                assignments: {
                    assignedHsd: bAssignedHsd,
                    assignedAdditionalHsd:
                        bAssignedAdditionalHsd,
                    assignedHsfp: bAssignedHsfp,
                    assignedReviewer:
                        bAssignedReviewer
                },

                lifecycle: {
                    open: bOpen,
                    assignReviewer: bAssignReviewer,
                    underReview: bUnderReview,
                    editRequested: bEditRequested,
                    reviewComplete: bReviewComplete,
                    checklistSubmitted:
                        bChecklistSubmitted,
                    checklistFinalized:
                        bChecklistFinalized
                },

                capabilities: {
                    view: bCanView,

                    editDetails:
                        bCanEditInspection,

                    editChecklist:
                        (
                            (
                                bHsd ||
                                bAdmin ||
                                bHsfp
                            ) &&
                            (
                                bOpen ||
                                bEditRequested
                            ) &&
                            !bChecklistFinalized
                        ),

                    submitChecklist:
                        (
                            (
                                bHsd ||
                                bAdmin ||
                                bHsfp
                            ) &&
                            (
                                bOpen ||
                                bEditRequested
                            ) &&
                            !bChecklistFinalized
                        ),

                    finalizeChecklist:
                        (
                            (
                                bHsd ||
                                bAdmin
                            ) &&
                            (
                                bOpen ||
                                bEditRequested
                            ) &&
                            bChecklistSubmitted
                        ),

                    editInspectionReport:
                        bCanEditInspection,

                    submitToReview:
                        bCanEditInspection,

                    changeReviewer:
                        bAdmin &&
                        bCanReassignReviewerStatus,

                    assignReviewer:
                        !bAdmin &&
                        bCoordinator &&
                        !sReviewerUpi &&
                        !bReviewComplete,

                    reviewComplete:
                        !bAdmin && bReviewer,

                    editRequested:
                        !bAdmin && bReviewer,

                    viewAttachments:
                        bCanView,

                    uploadAttachments:
                        bCanUploadAttachment,

                    deleteAnyAttachment:
                        bCanDeleteAnyAttachment,

                    deleteOwnAttachment:
                        bCanDeleteOwnAttachment,

                    /*
                     * Keep this old property temporarily because
                     * Object.view.xml currently uses it.
                     *
                     * We will replace the old binding when updating
                     * the Attachments tab.
                     */
                    addEditAttachments:
                        bCanUploadAttachment
                }
            };
        },


        /**
         * Writes the calculated authorization into the object model.
         *
         * @param {sap.ui.model.json.JSONModel} oInspectionModel Object model
         * @param {object} oInspection Inspection details
         * @param {object[]} aCoordinators Optional legacy parameter
         * @returns {object} Authorization result
         */
        applyInspectionAuthorization: function (
            oInspectionModel,
            oInspection,
            aCoordinators
        ) {
            var oAuthorization =
                this.deriveInspectionAuthorization(
                    oInspection,
                    aCoordinators
                );

            oInspectionModel.setProperty(
                "/authorization",
                oAuthorization
            );

            oInspectionModel.setProperty(
                "/editable",
                oAuthorization.capabilities.editDetails
            );

            return oAuthorization;
        },


        /**
         * Kept temporarily for compatibility with Object.controller.js.
         *
         * Coordinator identity now comes from Current Session User:
         * IS_COORDINATOR.
         *
         * @param {number|string} iInspectionId Inspection ID
         * @param {Function} fnSuccess Callback
         */
        loadCoordinatorAssignments: function (
            iInspectionId,
            fnSuccess
        ) {
            if (typeof fnSuccess === "function") {
                fnSuccess([]);
            }
        }
    };
});