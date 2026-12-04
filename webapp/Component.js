sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/core/routing/HashChanger",
    "sap/m/BusyDialog",
    "sap/m/MessageBox",
    "sap/ushell/library",
    "sls/wbg/ins/slsinswbginsptlall/model/models"
], (UIComponent, HashChanger, BusyDialog, MessageBox, sapUshellLib, models) => {
    "use strict";

    return UIComponent.extend("sls.wbg.ins.slsinswbginsptlall.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        _loadPdfMake: function () {
            return new Promise(function (resolve, reject) {
                if (
                    window.pdfMake &&
                    window.pdfMake.createPdf &&
                    window.pdfMake.vfs
                ) {
                    resolve();
                    return;
                }

                var sPdfMakeUrl = sap.ui.require.toUrl(
                    "sls/wbg/ins/slsinswbginsptlall/model/pdfmake.min.js"
                );

                var sFontsUrl = sap.ui.require.toUrl(
                    "sls/wbg/ins/slsinswbginsptlall/model/vfs_fonts.js"
                );

                var oPdfMakeScript =
                    document.createElement("script");

                oPdfMakeScript.src = sPdfMakeUrl;

                oPdfMakeScript.onload = function () {
                    var oFontsScript =
                        document.createElement("script");

                    oFontsScript.src = sFontsUrl;

                    oFontsScript.onload = function () {
                        if (
                            window.pdfMake &&
                            window.pdfMake.createPdf &&
                            window.pdfMake.vfs
                        ) {
                            resolve();
                            return;
                        }

                        reject(
                            new Error(
                                "pdfMake fonts were not initialized."
                            )
                        );
                    };

                    oFontsScript.onerror = function () {
                        reject(
                            new Error(
                                "Failed to load vfs_fonts.js."
                            )
                        );
                    };

                    document.head.appendChild(
                        oFontsScript
                    );
                };

                oPdfMakeScript.onerror = function () {
                    reject(
                        new Error(
                            "Failed to load pdfmake.min.js."
                        )
                    );
                };

                document.head.appendChild(
                    oPdfMakeScript
                );
            });
        },

        init: async function () {

            UIComponent.prototype.init.apply(this, arguments);
            try {
                await this._loadPdfMake();
            } catch (oError) {
                console.error(
                    "PDFMAKE LOAD ERROR:",
                    oError
                );
            }    

            // TODO: Change before deploy
            // var fullHash = HashChanger.getInstance().getHash(); // for the preview
            var fullHash = new HashChanger().getHash() // for the deploy
            var oParseHash = null;

            try {
                var urlParsing = await sapUshellLib.Container.getServiceAsync("URLParsing");
                oParseHash = urlParsing.parseShellHash(fullHash);
            } catch (error) {
                console.warn("FLP URL parsing unavailable:", error);
            }

            this.semanticObject = oParseHash && oParseHash.semanticObject
                ? oParseHash.semanticObject
                : "As9Kx4Pm7Qw2Rt8Y";

            console.log("Semantic Object:", this.semanticObject);

            this.setModel(models.createDeviceModel(), "device");

            // Preserve the common model before replacing the default model
            var oCommonModel = this.getModel();

            this.setModel(oCommonModel, "oCommonServiceModel");

            this.setModel(new sap.ui.model.json.JSONModel({
                post_setHeader: {
                    "Content-Type": "application/json; charset=utf-8",
                    "X-Content-Type-Options": "nosniff",
                    "X-Frame-Options": "DENY",
                    "X-XSS-Protection": "0; mode=block"
                },

                role: {
                    resolved: false,
                    semanticObject: this.semanticObject || "",
                    roleKey: "",
                    roleLabel: "",
                    servicePath: ""
                },

                currentUser: {
                    STAFFUPI: "",
                    STAFFEMAIL: "",
                    STAFFNAME: "",
                    JOBTI: "",
                    CCOID: null,
                    ISINACTIVE: 0,
                    IS_HSD: 0,
                    IS_ADMIN: 0,
                    IS_HSFP: 0,
                    IS_REVIEWER: 0,
                    IS_COORDINATOR: 0
                },

                currentUserUpi: this._getCurrentUserUpi()
            }), "oGlobalModel");

            await this._resolveRoleAndServiceModel(this.getManifestObject());

            if (!this.getModel("oGlobalModel").getProperty("/role/resolved")) {
                return;
            }

            this.getRouter().initialize();
        },

        _getCurrentUserUpi: function () {
            if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                var oUser = sap.ushell.Container.getUser();
                var sUpi = oUser && oUser.getId ? oUser.getId() : "";
                if (sUpi) {
                    return String(sUpi).trim().toLowerCase();
                }
            }
            return "";
        },

        _normalizeServicePath: function (vPath) {
            var sPath = String(vPath || "").trim();
            if (!sPath) {
                return "";
            }

            if (/^https?:\/\//i.test(sPath)) {
                return sPath.replace(/\/+$/, "") + "/";
            }

            sPath = sPath.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\/+$/, "");

            if (!sPath || sPath.indexOf(" ") !== -1) {
                return "";
            }

            if (/^odata\/v2(?:\/|$)/i.test(sPath)) {
                return sPath + "/";
            }

            return "odata/v2/" + sPath + "/";
        },

        _getSemanticObject: async function () {
            var sHash = "";
            try {
                var oHashChanger = HashChanger.getInstance();
                sHash = oHashChanger && oHashChanger.getHash ? oHashChanger.getHash() : "";
            } catch (oError) {
                sHash = "";
            }

            if (sapUshellLib && sapUshellLib.Container && sapUshellLib.Container.getServiceAsync) {
                try {
                    var oUrlParsing = await sapUshellLib.Container.getServiceAsync("URLParsing");
                    var oParsedHash = oUrlParsing && oUrlParsing.parseShellHash
                        ? oUrlParsing.parseShellHash(sHash)
                        : null;
                    if (oParsedHash && oParsedHash.semanticObject) {
                        return String(oParsedHash.semanticObject);
                    }
                } catch (oError) {
                    // Preview/local execution may not provide Launchpad URL parsing.
                }
            }

            var oMatch = String(sHash || "").match(/^([^-&]+)/);
            return oMatch ? oMatch[1] : "";
        },

        _resolveRoleAndServiceModel: async function () {

            var that = this;
            var oGlobalModel = this.getModel("oGlobalModel");
            // var oCommonModel = this.getModel("oCommonServiceModel");
            // var oCommonModel = new sap.ui.model.odata.v2.ODataModel(
            //     "/odata/v2/inscommonqk72xj9rta5wcz8bph4sldy/",
            //     {}
            // );

            // this.setModel(oCommonModel, "oCommonServiceModel");
            var sCommonURL = "/odata/v2/inscommonqk72xj9rta5wcz8bph4sldy/";

            if (!window.location.host.includes("applicationstudio")) {
                sCommonURL = jQuery.sap.getModulePath(
                    "sls/wbg/ins/slsinswbginsptlall"
                ) + sCommonURL;
            }

            var oCommonModel = new sap.ui.model.odata.v2.ODataModel(
                sCommonURL,
                {}
            );

            this.setModel(
                oCommonModel,
                "oCommonServiceModel"
            );

            var oBusyDialog = new BusyDialog({
                text: "Loading application role..."
            });

            oBusyDialog.open();

            try {
                await this._loadCurrentSessionUser();

                // Get role mappings
                var aMappings = await new Promise(function (resolve, reject) {
                    oCommonModel.read("/M8vQ2xLp7Kr4Ns9T", {
                        success: function (data) {
                            resolve(data.results || []);
                        },
                        error: reject
                    });
                });

                console.log("Role mappings:", aMappings);

                // Match FLP Semantic Object
                var oRole = aMappings.find(function (item) {
                    return item.RGUID === that.semanticObject &&
                        item.APPNM === "Inspection Portal";
                });

                console.log("Matched role:", oRole);

                if (!oRole) {
                    throw new Error("No matching role found.");
                }

                // var sServiceURL = "/odata/v2" + oRole.ROLPH;
                var sServiceURL = "/odata/v2" + oRole.ROLPH;

                if (!window.location.host.includes("applicationstudio")) {
                    sServiceURL = jQuery.sap.getModulePath(
                        "sls/wbg/ins/slsinswbginsptlall"
                    ) + sServiceURL;
                }
                console.log("DEPLOYMENT DEBUG", {
                    href: window.location.href,
                    baseURI: document.baseURI,
                    semanticObject: this.semanticObject,
                    commonService: oCommonModel.sServiceUrl,
                    roleService: sServiceURL,
                    role: oRole.ROLNM
                });

                // Create role-specific model
                var oRoleModel = new sap.ui.model.odata.v2.ODataModel(
                    sServiceURL,
                    {}
                );

                await oRoleModel.metadataLoaded();

                // Replace default model
                this.setModel(oRoleModel);

                // Save role information
                oGlobalModel.setProperty("/role/resolved", true);

                oGlobalModel.setProperty(
                    "/role/semanticObject",
                    this.semanticObject
                );

                oGlobalModel.setProperty(
                    "/role/roleKey",
                    oRole.RGUID
                );

                oGlobalModel.setProperty(
                    "/role/roleLabel",
                    oRole.ROLNM
                );

                oGlobalModel.setProperty(
                    "/role/servicePath",
                    sServiceURL
                );

                oGlobalModel.setProperty(
                    "/iRoleFlag",
                    Number(oRole.RLPID)
                );


                console.log("ROLE INITIALIZED SUCCESSFULLY", {
                    semanticObject: this.semanticObject,
                    applicationRole: oRole.ROLNM,
                    roleService: sServiceURL,

                    currentUser:
                        oGlobalModel.getProperty("/currentUser"),

                    currentUserUpi:
                        oGlobalModel.getProperty("/currentUserUpi"),

                    roleFlags: {
                        IS_HSD:
                            oGlobalModel.getProperty("/currentUser/IS_HSD"),

                        IS_ADMIN:
                            oGlobalModel.getProperty("/currentUser/IS_ADMIN"),

                        IS_HSFP:
                            oGlobalModel.getProperty("/currentUser/IS_HSFP"),

                        IS_REVIEWER:
                            oGlobalModel.getProperty("/currentUser/IS_REVIEWER"),

                        IS_COORDINATOR:
                            oGlobalModel.getProperty(
                                "/currentUser/IS_COORDINATOR"
                            )
                    }
                });

            } catch (error) {

                console.error("ROLE INITIALIZATION ERROR:", error);

                oGlobalModel.setProperty("/role/resolved", false);

                MessageBox.error(
                    "Unable to initialize application role. Please contact your administrator."
                );

            } finally {
                oBusyDialog.close();
            }
        },

        _loadCurrentSessionUser: function () {
            var oCommonModel = this.getModel("oCommonServiceModel");
            var oGlobalModel = this.getModel("oGlobalModel");

            if (!oCommonModel || !oGlobalModel) {
                return Promise.reject(
                    new Error("Common service model or global model is unavailable.")
                );
            }

            return new Promise(function (resolve, reject) {
                oCommonModel.read("/Bx5Ln8Hy1Qz3Kc6M", {
                    success: function (oData) {
                        var oCurrentUser = {};

                        if (
                            oData &&
                            Array.isArray(oData.results) &&
                            oData.results.length
                        ) {
                            oCurrentUser = oData.results[0];
                        } else if (
                            oData &&
                            oData.d &&
                            Array.isArray(oData.d.results) &&
                            oData.d.results.length
                        ) {
                            oCurrentUser = oData.d.results[0];
                        } else if (oData && oData.d) {
                            oCurrentUser = oData.d;
                        } else if (oData) {
                            oCurrentUser = oData;
                        }

                        var sStaffUpi = String(
                            oCurrentUser.STAFFUPI || ""
                        ).trim().toLowerCase();

                        var oNormalizedUser = {
                            STAFFUPI: sStaffUpi,
                            STAFFEMAIL: oCurrentUser.STAFFEMAIL || "",
                            STAFFNAME: oCurrentUser.STAFFNAME || "",
                            JOBTI: oCurrentUser.JOBTI || "",
                            CCOID: oCurrentUser.CCOID,
                            ISINACTIVE: Number(oCurrentUser.ISINACTIVE || 0),
                            IS_HSD: Number(oCurrentUser.IS_HSD || 0),
                            IS_ADMIN: Number(oCurrentUser.IS_ADMIN || 0),
                            IS_HSFP: Number(oCurrentUser.IS_HSFP || 0),
                            IS_REVIEWER: Number(
                                oCurrentUser.IS_REVIEWER || 0
                            ),
                            IS_COORDINATOR: Number(
                                oCurrentUser.IS_COORDINATOR || 0
                            )
                        };

                        oGlobalModel.setProperty(
                            "/currentUser",
                            oNormalizedUser
                        );

                        oGlobalModel.setProperty(
                            "/currentUserUpi",
                            sStaffUpi ||
                            oGlobalModel.getProperty("/currentUserUpi") ||
                            ""
                        );

                        console.log(
                            "CURRENT SESSION USER INITIALIZED",
                            oNormalizedUser
                        );

                        resolve(oNormalizedUser);
                    },

                    error: function (oError) {
                        console.error(
                            "CURRENT SESSION USER API ERROR:",
                            oError
                        );

                        reject(
                            new Error(
                                "Unable to load the current session user."
                            )
                        );
                    }
                });
            });
        },


    });
});