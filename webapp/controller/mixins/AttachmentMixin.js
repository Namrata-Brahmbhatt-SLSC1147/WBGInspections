sap.ui.define([
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Label",
    "sap/m/Input",
    "sap/m/TextArea",
    "sap/m/MessageStrip",
    "sap/m/List",
    "sap/m/StandardListItem",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/FlexItemData",
    "sap/m/BusyDialog",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/ui/unified/FileUploader",
    "sap/ui/model/json/JSONModel",
    "sap/m/upload/UploadSet",
    "sap/m/OverflowToolbar",
    "sap/m/Title",
    "sap/m/ToolbarSpacer",
    "sap/m/Popover",
    "sap/m/Text",
    "sap/ui/core/Icon",
    "sap/ui/core/BusyIndicator"
], function (
    Dialog, Button, Label, Input, TextArea, MessageStrip, List,
    StandardListItem, VBox, HBox, FlexItemData, BusyDialog,
    MessageBox, MessageToast, Select, Item, FileUploader, JSONModel,
    UploadSet, OverflowToolbar, Title, ToolbarSpacer, Popover, Text, Icon, BusyIndicator
) {
    "use strict";

    var MAX_FILES = 10;

    return {

        initAttachmentsModel: function (oTargetModel, sContextKey) {
            var sKey = sContextKey || "attachments";
            if (oTargetModel && !oTargetModel.getProperty("/" + sKey)) {
                oTargetModel.setProperty("/" + sKey, []);
            }
            if (!this.getView().getModel("attachmentDraft")) {
                this.getView().setModel(new JSONModel({
                    uploadedBy: this._getCurrentUserLabel(),
                    uploadedDate: this._formatTodayDisplay(),
                    documentTypeId: "",
                    documentTypeText: "",
                    documentTypes: [],
                    documentTitle: "",
                    notes: "",
                    stagedFiles: []
                }), "attachmentDraft");
            }
        },

        _getCurrentUserLabel: function () {
            var oComponent =
                this.getOwnerComponent &&
                this.getOwnerComponent();

            var oGlobalModel =
                oComponent &&
                oComponent.getModel("oGlobalModel");

            if (oGlobalModel) {
                var oCurrentUser =
                    oGlobalModel.getProperty("/currentUser") || {};

                var sStaffName =
                    String(oCurrentUser.STAFFNAME || "").trim();

                if (
                    sStaffName &&
                    sStaffName.toLowerCase() !==
                    "undefined undefined"
                ) {
                    return sStaffName;
                }

                var sStaffUpi =
                    String(oCurrentUser.STAFFUPI || "").trim();

                if (sStaffUpi) {
                    return sStaffUpi;
                }
            }

            return "Current User";
        },

        _getAttachmentDocumentTypes: function () {
            var oInspectionModel =
                this.getView().getModel("inspection");

            /*
             * Create Inspection already loads all master dropdowns.
             * Reuse DOCUMENT_TYPE from there.
             */
            if (oInspectionModel) {
                var aDocumentTypes =
                    oInspectionModel.getProperty(
                        "/masterDropdowns/DOCUMENT_TYPE"
                    ) || [];

                if (aDocumentTypes.length) {
                    return Promise.resolve(aDocumentTypes);
                }
            }

            /*
             * Object / drill-down pages may not have the
             * inspection masterDropdowns model available.
             * Load the same master API only in that case.
             */
            var oODataModel =
                this.getOwnerComponent().getModel();

            return new Promise(function (resolve, reject) {
                oODataModel.read("/K7mP2xN9Qd4Lw8Rs", {
                    success: function (oData) {
                        console.log("Loaded DOCUMENT_TYPE:", oData);
                        var aDocumentTypes =
                            ((oData && oData.results) || [])
                                .filter(function (oItem) {
                                    return (
                                        oItem.DDTYP === "DOCUMENT_TYPE" &&
                                        Number(oItem.ISACT) === 0
                                    );
                                })
                                .sort(function (a, b) {
                                    return (
                                        (Number(a.COLID) || 0) -
                                        (Number(b.COLID) || 0)
                                    );
                                })
                                .map(function (oItem) {
                                    return {
                                        key: Number(oItem.DDUID),
                                        id: Number(oItem.DDUID),
                                        text: oItem.DDVAL
                                    };
                                });

                        resolve(aDocumentTypes);
                    },
                    error: function (oError) {
                        console.error(
                            "Failed to load DOCUMENT_TYPE:",
                            oError
                        );
                        reject(oError);
                    }
                });
            });
        },

        // uploadStagedAttachmentsForInspection: function (iNewInsId, fnDone) {
        //     var oInspectionModel = this.getView().getModel("inspection");
        //     var aStaged = (oInspectionModel && oInspectionModel.getProperty("/attachments")) || [];

        //     if (!iNewInsId || !aStaged.length) {
        //         if (fnDone) {
        //             fnDone();
        //         }
        //         return;
        //     }

        //     var oCtxIds = this._getAttachmentContextIds(iNewInsId);

        //     this._ensureCmisFolder(oCtxIds).always(function () {
        //         var aUploaded = this._onUploadFile(aStaged, oCtxIds);
        //         if (!aUploaded.length) {
        //             if (fnDone) {
        //                 fnDone();
        //             }
        //             return;
        //         }

        //         // Group by documentTitle + notes so each attachment group keeps its own title/notes
        //         var mGroups = {};
        //         aUploaded.forEach(function (oItem) {
        //             var sKey = (oItem.documentTitle || "Inspection Attachment") + "||" + (oItem.notes || "");
        //             if (!mGroups[sKey]) {
        //                 mGroups[sKey] = {
        //                     title: oItem.documentTitle || "Inspection Attachment",
        //                     notes: oItem.notes || "",
        //                     items: []
        //                 };
        //             }
        //             mGroups[sKey].items.push(oItem);
        //         });

        //         var aGroupList = Object.keys(mGroups).map(function (sKey) {
        //             return mGroups[sKey];
        //         });

        //         var iIdx = 0;
        //         var fnNextGroup = function () {
        //             if (iIdx >= aGroupList.length) {
        //                 if (fnDone) {
        //                     fnDone();
        //                 }
        //                 return;
        //             }
        //             var oGrp = aGroupList[iIdx++];
        //             this._postCreateAttachmentPayload(iNewInsId, oGrp.title, oGrp.notes, oGrp.items, fnNextGroup);
        //         }.bind(this);

        //         fnNextGroup();
        //     }.bind(this));
        // },

        _formatTodayDisplay: function () {
            var d = new Date();
            return String(d.getMonth() + 1).padStart(2, "0") + "/" +
                String(d.getDate()).padStart(2, "0") + "/" +
                d.getFullYear();
        },

        _formatAttachmentDisplayDate: function (vDate) {
            if (!vDate) {
                return "";
            }

            var oDate = vDate;

            // OData may already convert Edm.Date into a JS Date.
            if (!(oDate instanceof Date)) {

                // Handle /Date(1234567890)/ format if returned.
                var aMatch =
                    String(vDate).match(
                        /\/Date\((\d+)\)\//
                    );

                if (aMatch) {
                    oDate = new Date(
                        Number(aMatch[1])
                    );
                } else {
                    oDate = new Date(vDate);
                }
            }

            if (
                !(oDate instanceof Date) ||
                isNaN(oDate.getTime())
            ) {
                return String(vDate);
            }

            return (
                String(
                    oDate.getMonth() + 1
                ).padStart(2, "0") +
                "/" +
                String(
                    oDate.getDate()
                ).padStart(2, "0") +
                "/" +
                oDate.getFullYear()
            );
        },

        _CurrentDateTimeFormatter: function () {
            var d = new Date();
            var pad = function (n) { return String(n).padStart(2, "0"); };
            return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "_" +
                pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
        },

        _getSubmissionDate: function () {
            var d = new Date();
            return d.getFullYear() + "-" +
                String(d.getMonth() + 1).padStart(2, "0") + "-" +
                String(d.getDate()).padStart(2, "0");
        },

        _getSubmissionTime: function () {
            var d = new Date();
            return String(d.getHours()).padStart(2, "0") + ":" +
                String(d.getMinutes()).padStart(2, "0") + ":" +
                String(d.getSeconds()).padStart(2, "0");
        },

        // ------------ Attachment Upload / CMIS ------------------
        _getCmisRootUrlPostGet: function (scallFor) {
            var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
            var appPath = appId.replaceAll(".", "/");
            var sModulePath = jQuery.sap.getModulePath(appPath) || ".";
            // Normalize "./" or "." so "/http/..." is never doubled or malformed
            var sBase = sModulePath.replace(/\/+$/, "");
            if (sBase === ".") {
                sBase = "";
            }
            var sURL = window.location.href;
            var sInstanceName = sURL.includes("config-cf-wbg-yzu72foi")
                ? "DEV"
                : sURL.includes("internel-qa-wbg-035f4s8a")
                    ? "IQA"
                    : sURL.includes("scq-um6wxvum")
                        ? "CQA"
                        : "DEV";
            return sBase + "/http/WBG/" + sInstanceName + "/INSP/" + scallFor;
        },

        _getCheckFileType: function (sFile) {
            var oMimeTypeMap = {
                ".mov": "video/quicktime",
                ".mp4": "video/mp4"
            };
            var sCurrentFileExtension = sFile.substring(sFile.lastIndexOf(".")).toLowerCase();
            return oMimeTypeMap[sCurrentFileExtension];
        },

        _getAttachmentContextIds: function (vOverrideInsId) {
            var oObjectModel = this.getView().getModel("object");
            var oInspectionModel = this.getView().getModel("inspection");

            var sRawInsId = vOverrideInsId ||
                (oObjectModel && oObjectModel.getProperty("/inspectionId")) ||
                (oInspectionModel && (
                    oInspectionModel.getProperty("/form/inspectionId") ||
                    oInspectionModel.getProperty("/inspectionId")
                )) ||
                "";

            var nInsId = sRawInsId ? Number(sRawInsId) : null;
            if (nInsId !== null && isNaN(nInsId)) {
                nInsId = null;
            }

            var sFiscalYear = (oObjectModel && oObjectModel.getProperty("/fiscalYear")) ||
                (oInspectionModel && (
                    oInspectionModel.getProperty("/form/fiscalYear") ||
                    oInspectionModel.getProperty("/fiscalYear")
                )) ||
                String(new Date().getFullYear());

            return {
                insId: nInsId,
                folderName: nInsId ? String(nInsId) : null,
                folderPath: "INS_CASES/" + sFiscalYear
            };
        },

        _ensureCmisFolder: function (oCtxIds) {
            var sFolderUrl = this._getCmisRootUrlPostGet("Folder");

            return $.ajax({
                url: sFolderUrl,
                type: "POST",
                headers: {
                    FolderName: oCtxIds.folderName,
                    FolderPath: oCtxIds.folderPath
                },
                cache: false,
                processData: false,
                contentType: false
            }).then(
                function (oResponse) {
                    return oResponse;
                },
                function (oError) {
                    if (oError.status === 409) {
                        return { alreadyExists: true };
                    }
                    return $.Deferred().reject(oError).promise();
                }
            );
        },

        _onUploadFile: function (aAttachmentsArray, oCtxIds) {
            var oResolvedCtx = oCtxIds || this._getAttachmentContextIds();
            if (!oResolvedCtx.folderName) {
                return [];
            }

            var sRootURL = this._getCmisRootUrlPostGet("Post");
            var aUploaded = [];
            var aFailed = [];

            for (var i = 0; i < aAttachmentsArray.length; i++) {
                var oEntry = aAttachmentsArray[i];
                var oFileObject = oEntry.oFileObject ||
                    oEntry.fileObject ||
                    (oEntry.getFileObject && oEntry.getFileObject());
                var sFile = oEntry.name ||
                    oEntry.fileName ||
                    oEntry.ATTNM ||
                    (oEntry.getFileName && oEntry.getFileName());

                if (!oFileObject || !sFile) {
                    continue;
                }

                var sCurrentDate = this._CurrentDateTimeFormatter() || "";
                if (oFileObject.type === "") {
                    var sNewFileType = this._getCheckFileType(sFile);
                    if (sNewFileType) {
                        oFileObject = new File([oFileObject], sFile, { type: sNewFileType });
                    }
                }

                var uniqueCode = Math.floor((1 + Math.random()) * 0x10000).toString(16);
                var sUnique3digitCode = Math.floor((1 + Math.random()) * 0x100).toString(16);
                var iDot = sFile.lastIndexOf(".");
                var sBaseName = iDot > -1 ? sFile.substr(0, iDot) : sFile;
                var sExt = iDot > -1 ? sFile.substr(iDot + 1) : "";
                var sFileName = sBaseName + "_INS_" + sCurrentDate + "_" + i + "_" + uniqueCode + sUnique3digitCode + (sExt ? "." + sExt : "");

                $.ajax(sRootURL, {
                    type: "POST",
                    headers: {
                        FolderName: oResolvedCtx.folderName,
                        FolderPath: oResolvedCtx.folderPath,
                        fileName: btoa(sFileName)
                    },
                    data: oFileObject,
                    cache: false,
                    processData: false,
                    async: false,
                    contentType: false,
                    success: function (response) {
                        aUploaded.push({
                            CMISD: response["cmis:objectId"],
                            ATTNM: sFile,
                            ATUNI: response["cmis:name"] || sFileName,
                            ATSIZ: oFileObject.size || 0,

                            documentTypeId:
                                Number(oEntry.documentTypeId || 0),
                            documentTypeText:
                                oEntry.documentTypeText || "",

                            documentTitle:
                                oEntry.documentTitle || "",
                            notes:
                                oEntry.notes || "",
                            uploadedBy:
                                oEntry.uploadedBy || "",
                            uploadedDate:
                                oEntry.uploadedDate || ""
                        });
                    },
                    error: function (err) {
                        aFailed.push(sFile);
                        MessageBox.error("Failed to upload file: " + sFile);
                        console.error("CMIS upload error:", err);
                    }
                });
            }

            this.aUploaded = aUploaded;
            this.aFailedAttch = aFailed;
            return aUploaded;
        },

        _canAddEditAttachments: function () {
            var oObjectModel =
                this.getView().getModel("object");

            var oInspectionModel =
                this.getView().getModel("inspection");

            /*
            * Create Inspection context:
            * There is no existing INSID yet, so attachments
            * are staged and uploaded after creation.
            */
            if (!oObjectModel && oInspectionModel) {
                return true;
            }

            /*
            * Existing inspection drill-down:
            * Permission comes from AuthorizationMixin.
            */
            if (oObjectModel) {
                var oCapabilities =
                    oObjectModel.getProperty(
                        "/authorization/capabilities"
                    ) || {};

                /*
                * Support the new capability name first.
                * Keep addEditAttachments temporarily for
                * compatibility with existing authorization.
                */
                return Boolean(
                    oCapabilities.uploadAttachments ||
                    oCapabilities.addEditAttachments
                );
            }

            return false;
        },

        _onSubmitAttachmentDialog: function () {
            var oCtxIds = this._getAttachmentContextIds();
            if (oCtxIds.insId && !this._canAddEditAttachments()) {
                MessageToast.show("You are not authorized to add attachments for this inspection.");
                return;
            }

            var oDraftModel = this.getView().getModel("attachmentDraft");
            var oDraft = oDraftModel.getData();
            // if (!oDraft.documentTypeId) {
            //     MessageToast.show(
            //         "Please select a Document Type."
            //     );
            //     return;
            // }

            // if (!oDraft.documentTitle || !oDraft.documentTitle.trim()) {
            //     MessageToast.show("Please enter a Document Title.");
            //     return;
            // }
            // if (!oDraft.notes || !oDraft.notes.trim()) {
            //     MessageToast.show("Please enter Notes.");
            //     return;
            // }

            if (!oDraft.stagedFiles || !oDraft.stagedFiles.length) {
                MessageToast.show("Please add attachment");
                return;
            }

            var oCtxIds = this._getAttachmentContextIds();
            var oObjectModel = this.getView().getModel("object");
            var oInspectionModel = this.getView().getModel("inspection");
            var oTargetModel = oObjectModel || oInspectionModel;
            var aExisting = (oTargetModel && oTargetModel.getProperty("/attachments")) || [];
            var sTitle = oDraft.documentTitle.trim();
            var sNotes = oDraft.notes.trim();
            var iDocumentTypeId =
                Number(oDraft.documentTypeId);

            if (!oCtxIds.insId) {
                var aStagedRows = oDraft.stagedFiles.map(function (oFileItem) {
                    return {
                        ATBID: 0,
                        ATTID: 0,
                        INSID: null,
                        CMISD: "",
                        ATTNM: oFileItem.name,
                        ATUNI: "",
                        ATTPE: 140,
                        APPID: 138,
                        ATSIZ: oFileItem.size || 0,
                        oFileObject: oFileItem.oFileObject || oFileItem.fileObject,
                        documentTitle: sTitle,
                        documentTypeId: Number(oDraft.documentTypeId),
                        documentTypeText: oDraft.documentTypeText,
                        notes: sNotes,
                        uploadedBy: oDraft.uploadedBy,
                        uploadedDate: oDraft.uploadedDate,
                        _staged: true
                    };
                });

                if (oInspectionModel) {
                    oInspectionModel.setProperty("/attachments", aExisting.concat(aStagedRows));
                }
                this._oAddAttachmentDialog.close();
                MessageToast.show("Attachment staged for upload after inspection creation.");
                return;
            }
            //BusyIndicator.show(0);

            this._ensureCmisFolder(oCtxIds).always(function () {
                var aUploaded = this._onUploadFile(oDraft.stagedFiles, oCtxIds);
                if (!aUploaded || !aUploaded.length) {
                    //BusyIndicator.hide();
                    return;
                }

                var aNewRows = aUploaded.map(function (oItem) {
                    return {
                        ATBID: 0,
                        ATTID: 0,
                        INSID: oCtxIds.insId,
                        CMISD: oItem.CMISD,
                        ATTNM: oItem.ATTNM,
                        ATUNI: oItem.ATUNI,
                        ATTPE: 140,
                        APPID: 138,
                        ATSIZ: oItem.ATSIZ || 0,
                        documentTitle: sTitle,
                        notes: sNotes,
                        uploadedBy: oDraft.uploadedBy,
                        uploadedDate: oDraft.uploadedDate
                    };
                });

                this._postCreateAttachmentPayload(
                    oCtxIds.insId,
                    iDocumentTypeId,
                    sTitle,
                    sNotes,
                    aNewRows,
                    function (iRecordId) {
                        aNewRows.forEach(function (r) {
                            r.ATBID = iRecordId || r.ATBID;
                        });
                        if (oTargetModel) {
                            oTargetModel.setProperty("/attachments", aExisting.concat(aNewRows));
                        }
                        this.loadAttachments(oCtxIds.insId, oTargetModel);
                        this._oAddAttachmentDialog.close();
                        MessageToast.show("Attachments are uploaded successfully.");
                        //BusyIndicator.hide();
                    }.bind(this));
            }.bind(this));
        },

        uploadStagedAttachmentsForInspection: function (iNewInsId, fnDone) {
            var oInspectionModel = this.getView().getModel("inspection");
            var aAllAttachments = (oInspectionModel && oInspectionModel.getProperty("/attachments")) || [];
            var aStaged = [];

            aAllAttachments.forEach(function (oDocument) {

                var aDocumentFiles =
                    oDocument.stagedFiles || [];

                aDocumentFiles.forEach(function (oFile) {

                    aStaged.push({
                        name: oFile.name,
                        fileName: oFile.name,
                        ATTNM: oFile.name,

                        size: oFile.size || 0,
                        ATSIZ: oFile.size || 0,

                        oFileObject:
                            oFile.oFileObject ||
                            oFile.fileObject,

                        fileObject:
                            oFile.fileObject ||
                            oFile.oFileObject,

                        documentTitle:
                            oDocument.documentTitle,

                        documentTypeId:
                            oDocument.documentTypeId,

                        documentTypeText:
                            oDocument.documentTypeText,

                        notes:
                            oDocument.notes,

                        uploadedBy:
                            oDocument.uploadedBy,

                        uploadedDate:
                            oDocument.uploadedDate,

                        _staged: true
                    });

                });

            });

            if (!iNewInsId || !aStaged.length) {
                if (oInspectionModel) {
                    oInspectionModel.setProperty(
                        "/attachments",
                        []
                    );
                }

                if (
                    typeof this._clearCreateInspectionUploadSet ===
                    "function"
                ) {
                    this._clearCreateInspectionUploadSet();
                }

                if (fnDone) {
                    fnDone();
                }

                return;
            }
            if (oInspectionModel) {
                oInspectionModel.setProperty("/form/inspectionId", iNewInsId);
            }

            var oCtxIds = this._getAttachmentContextIds(iNewInsId);

            this._ensureCmisFolder(oCtxIds).always(function () {
                var aUploaded = this._onUploadFile(aStaged, oCtxIds);
                if (!aUploaded.length) {
                    if (fnDone) {
                        fnDone();
                    }
                    return;
                }

                var mGroups = {};
                aUploaded.forEach(function (oItem) {
                    var sKey =
                        String(oItem.documentTypeId || "") +
                        "||" +
                        (oItem.documentTitle || "Inspection Attachment") +
                        "||" +
                        (oItem.notes || "");
                    if (!mGroups[sKey]) {
                        mGroups[sKey] = {
                            documentTypeId:
                                Number(oItem.documentTypeId),
                            title:
                                oItem.documentTitle ||
                                "Inspection Attachment",
                            notes:
                                oItem.notes || "",
                            items: []
                        };
                    }
                    mGroups[sKey].items.push({
                        ATBID: 0,
                        ATTID: 0,
                        INSID: iNewInsId,
                        CMISD: oItem.CMISD,
                        ATTNM: oItem.ATTNM,
                        ATUNI: oItem.ATUNI,
                        ATTPE: 140,
                        APPID: 138,
                        ATSIZ: oItem.ATSIZ || 0,
                        uploadedBy: oItem.uploadedBy,
                        uploadedDate: oItem.uploadedDate
                    });
                });

                var aGroupList = Object.keys(mGroups).map(function (sKey) {
                    return mGroups[sKey];
                });

                var iIdx = 0;
                var fnNextGroup = function () {
                    if (iIdx >= aGroupList.length) {

                        // Attachment upload for the newly created inspection
                        // is complete. Do not retain staged files for the
                        // next Create Inspection session.
                        if (oInspectionModel) {
                            oInspectionModel.setProperty(
                                "/attachments",
                                []
                            );
                        }
                        /*
                        * The Create Inspection UploadSet is not bound to
                        * inspection>/attachments. Remove its retained items
                        * after the successful upload.
                        */
                        if (
                            typeof this._clearCreateInspectionUploadSet ===
                            "function"
                        ) {
                            this._clearCreateInspectionUploadSet();
                        }

                        // Also clear the attachment dialog draft state.
                        var oDraftModel =
                            this.getView().getModel("attachmentDraft");

                        if (oDraftModel) {
                            oDraftModel.setProperty(
                                "/stagedFiles",
                                []
                            );
                            oDraftModel.setProperty(
                                "/documentTypeId",
                                ""
                            );
                            oDraftModel.setProperty(
                                "/documentTypeText",
                                ""
                            );
                            oDraftModel.setProperty(
                                "/documentTitle",
                                ""
                            );
                            oDraftModel.setProperty(
                                "/notes",
                                ""
                            );
                        }

                        if (fnDone) {
                            fnDone();
                        }

                        return;
                    }

                    var oGrp = aGroupList[iIdx++];
                    this._postCreateAttachmentPayload(
                        iNewInsId,
                        oGrp.documentTypeId,
                        oGrp.title,
                        oGrp.notes,
                        oGrp.items,
                        fnNextGroup,
                        true
                    );
                }.bind(this);

                fnNextGroup();
            }.bind(this));
        },

        onAddAttachmentRow: function () {
            var oInspectionModel =
                this.getView().getModel("inspection");

            if (!oInspectionModel) {
                return;
            }

            var aAttachments =
                (
                    oInspectionModel.getProperty(
                        "/attachments"
                    ) || []
                ).slice();

            if (aAttachments.length >= MAX_FILES) {
                MessageToast.show(
                    "Maximum limit is 10 documents"
                );
                return;
            }

            aAttachments.push({
                ATBID: 0,
                ATTID: 0,
                INSID: null,
                CMISD: "",
                ATTNM: "",
                ATUNI: "",
                ATTPE: 140,
                APPID: 138,
                ATSIZ: 0,

                documentTitle: "",
                documentTypeId: "",
                documentTypeText: "",
                notes: "",

                uploadedBy:
                    this._getCurrentUserLabel(),

                uploadedDate:
                    this._formatTodayDisplay(),

                oFileObject: null,
                _staged: true,

                stagedFiles: [],
                attachmentNames: "",

                // documentTitleState: "None",
                // documentTypeState: "None",
                // notesState: "None",
                fileError: false
            });

            oInspectionModel.setProperty(
                "/attachments",
                aAttachments
            );

            // var oTable =
            //     this.byId(
            //         "createInspectionAttachmentsTable"
            //     );

            // if (oTable && oTable.getRowMode()) {
            //     oTable.getRowMode().setRowCount(
            //         Math.max(
            //             1,
            //             Math.min(
            //                 aAttachments.length,
            //                 10
            //             )
            //         )
            //     );
            // }
        },

        onOpenCreateAttachmentDialog: function (oEvent) {
            var oContext =
                oEvent.getSource().getBindingContext(
                    "inspection"
                );

            if (!oContext) {
                return;
            }

            /*
             * Store the exact Create Inspection row that
             * opened the Attachment dialog.
             */
            this._sCreateAttachmentRowPath =
                oContext.getPath();

            if (!this._oCreateRowAttachmentDialog) {
                this._oCreateRowAttachmentDialog =
                    this._buildCreateRowAttachmentDialog();

                this.getView().addDependent(
                    this._oCreateRowAttachmentDialog
                );
            }

            this._resetCreateRowAttachmentDialog();
            this._oCreateRowAttachmentDialog.open();
        },

        _addCreateRowAttachment: function () {
            if (!this._oPendingCreateRowFile) {
                MessageToast.show(
                    "Please select an attachment."
                );
                return;
            }

            if (!this._sCreateAttachmentRowPath) {
                MessageToast.show(
                    "The attachment row could not be found."
                );
                return;
            }

            var oInspectionModel =
                this.getView().getModel(
                    "inspection"
                );

            if (!oInspectionModel) {
                return;
            }

            var oFile =
                this._oPendingCreateRowFile;

            var sRowPath =
                this._sCreateAttachmentRowPath;

            /*
             * One attachment per row.
             *
             * Replace stagedFiles with a new one-item array.
             * Do not append or push another file.
             */
            oInspectionModel.setProperty(
                sRowPath + "/stagedFiles",
                [
                    {
                        name: oFile.name,
                        fileName: oFile.name,
                        size: oFile.size || 0,
                        oFileObject: oFile,
                        fileObject: oFile,
                        uploadSetItemId: ""
                    }
                ]
            );

            /*
             * Maintain the older row properties because the
             * existing upload code supports them as fallbacks.
             */
            oInspectionModel.setProperty(
                sRowPath + "/ATTNM",
                oFile.name
            );

            oInspectionModel.setProperty(
                sRowPath + "/ATSIZ",
                oFile.size || 0
            );

            oInspectionModel.setProperty(
                sRowPath + "/oFileObject",
                oFile
            );

            oInspectionModel.setProperty(
                sRowPath + "/fileObject",
                oFile
            );

            oInspectionModel.setProperty(
                sRowPath + "/attachmentNames",
                oFile.name
            );

            oInspectionModel.setProperty(
                sRowPath + "/fileError",
                false
            );

            oInspectionModel.setProperty(
                sRowPath + "/_staged",
                true
            );

            oInspectionModel.updateBindings(true);

            this._oCreateRowAttachmentDialog.close();

            MessageToast.show(
                "Attachment added."
            );
        },

        _resetCreateRowAttachmentDialog: function () {
            this._oPendingCreateRowFile = null;

            if (this._oCreateRowFileName) {
                this._oCreateRowFileName.setText("");
                this._oCreateRowFileName.setTooltip("");
            }

            if (this._oCreateRowReplaceUploader) {
                this._oCreateRowReplaceUploader.setValue("");
            }

            if (this._oCreateRowUploadSet) {
                var oUploadSet = this._oCreateRowUploadSet;

                var aItems = oUploadSet.getItems().concat(
                    oUploadSet.getIncompleteItems()
                );

                aItems.forEach(function (oItem) {
                    oUploadSet.removeItem(oItem);
                    oItem.destroy();
                });

                oUploadSet.setVisible(true);
            }

            if (this._oCreateRowSelectedContainer) {
                this._oCreateRowSelectedContainer.setVisible(false);
            }
        },

        onCreateAttachmentTitleLiveChange: function (oEvent) {
            var oInput = oEvent.getSource();
            var sValue = String(
                oEvent.getParameter("value") || ""
            );

            if (sValue.length >= 300) {
                if (
                    !oInput.data(
                        "createTitleLimitToastShown"
                    )
                ) {
                    MessageToast.show(
                        "Maximum limit is 300 characters"
                    );

                    oInput.data(
                        "createTitleLimitToastShown",
                        true
                    );
                }
            } else {
                oInput.data(
                    "createTitleLimitToastShown",
                    false
                );
            }

            // this.onInlineAttachmentFieldChange(
            //     oEvent
            // );
        },

        onCreateAttachmentDescriptionLiveChange:
            function (oEvent) {
                var oTextArea = oEvent.getSource();
                var sValue = String(
                    oEvent.getParameter("value") || ""
                );

                if (sValue.length >= 500) {
                    if (
                        !oTextArea.data(
                            "createDescriptionLimitToastShown"
                        )
                    ) {
                        MessageToast.show(
                            "Maximum limit is 500 characters"
                        );

                        oTextArea.data(
                            "createDescriptionLimitToastShown",
                            true
                        );
                    }
                } else {
                    oTextArea.data(
                        "createDescriptionLimitToastShown",
                        false
                    );
                }

                // this.onInlineAttachmentFieldChange(
                //     oEvent
                // );
            },

        onInlineAttachmentTypeChange: function (oEvent) {
            var oSelect = oEvent.getSource();

            var oContext =
                oSelect.getBindingContext("inspection");

            if (!oContext) {
                return;
            }

            var oSelectedItem =
                oEvent.getParameter("selectedItem");

            var sSelectedKey =
                oSelect.getSelectedKey();

            oContext.getModel().setProperty(
                oContext.getPath() + "/documentTypeId",
                sSelectedKey
                    ? Number(sSelectedKey)
                    : ""
            );

            oContext.getModel().setProperty(
                oContext.getPath() + "/documentTypeText",
                oSelectedItem
                    ? oSelectedItem.getText()
                    : ""
            );

            // oContext.getModel().setProperty(
            //     oContext.getPath() + "/documentTypeState",
            //     sSelectedKey ? "None" : "Error"
            // );
        },

        _validateInlineAttachmentRows: function () {
            var oInspectionModel =
                this.getView().getModel("inspection");

            if (!oInspectionModel) {
                return true;
            }

            var aAttachments =
                oInspectionModel.getProperty(
                    "/attachments"
                ) || [];

            var bValid = true;

            aAttachments.forEach(function (
                oAttachment,
                iIndex
            ) {
                var sBasePath =
                    "/attachments/" + iIndex;

                var bTitleValid =
                    Boolean(
                        String(
                            oAttachment.documentTitle || ""
                        ).trim()
                    );

                var bTypeValid =
                    Boolean(
                        oAttachment.documentTypeId
                    );


                var bFileValid =
                    Boolean(
                        (
                            oAttachment.stagedFiles &&
                            oAttachment.stagedFiles.length > 0
                        ) ||
                        oAttachment.oFileObject ||
                        oAttachment.fileObject ||
                        oAttachment.CMISD
                    );

                // oInspectionModel.setProperty(
                //     sBasePath + "/documentTitleState",
                //     bTitleValid ? "None" : "Error"
                // );

                // oInspectionModel.setProperty(
                //     sBasePath + "/documentTypeState",
                //     bTypeValid ? "None" : "Error"
                // );

                // oInspectionModel.setProperty(
                //     sBasePath + "/notesState",
                //     bNotesValid ? "None" : "Error"
                // );

                oInspectionModel.setProperty(
                    sBasePath + "/fileError",
                    !bFileValid
                );

                if (
                    !bFileValid || !bTitleValid || !bTypeValid
                ) {
                    bValid = false;
                }
            });

            oInspectionModel.updateBindings(true);

            // if (!bValid) {
            //     MessageToast.show(
            //         "Complete all mandatory attachment fields."
            //     );
            // }

            return bValid;
        },


        onOpenDocumentAttachments: function (oEvent) {
            var oSource =
                oEvent.getSource();

            var oContext =
                oSource.getBindingContext("object");

            if (!oContext) {
                return;
            }

            var oDocument =
                oContext.getObject();

            var aFiles =
                oDocument.files || [];

            if (!aFiles.length) {
                MessageToast.show(
                    "No attachments found."
                );

                return;
            }

            var oPopover = new Popover({
                title: "Uploaded Attachments",
                placement: "Auto",
                contentWidth: "20rem"
            });

            var oList = new List({
                showSeparators: "Inner"
            });

            aFiles.forEach(function (oFile) {

                oList.addItem(
                    new StandardListItem({
                        title: oFile.ATTNM,
                        icon: "sap-icon://attachment",
                        type: "Active",

                        press: function () {
                            oPopover.close();

                            this._downloadAttachmentFile(
                                oFile
                            );
                        }.bind(this)
                    })
                );

            }.bind(this));

            oPopover.addContent(oList);

            this.getView().addDependent(
                oPopover
            );

            oPopover.openBy(
                oSource
            );
        },

        _buildAddAttachmentDialog: function () {
            var that = this;
            var oDraftModel = this.getView().getModel("attachmentDraft");

            var oDocumentTypeSelect = new Select({
                width: "100%",
                selectedKey: "{attachmentDraft>/documentTypeId}",
                forceSelection: false,
                items: {
                    path: "attachmentDraft>/documentTypes",
                    template: new Item({
                        key: "{attachmentDraft>key}",
                        text: "{attachmentDraft>text}"
                    })
                },
                change: function (oEvent) {
                    var oSelectedItem = oEvent.getParameter("selectedItem");

                    oDraftModel.setProperty(
                        "/documentTypeText",
                        oSelectedItem ? oSelectedItem.getText() : ""
                    );

                    oEvent.getSource().setValueState("None");
                }
            });

            var oTitleInput = new Input({
                value: "{attachmentDraft>/documentTitle}",
                placeholder: "Maximum character limit is 100",
                maxLength: 100
            });

            var oNotesArea = new TextArea({
                value: "{attachmentDraft>/notes}",
                rows: 2,
                growing: true,
                growingMaxLines: 5,
                width: "100%",
                placeholder: "Maximum character limit is 500",
                maxLength: 500
            });

            var oUploadSet = new UploadSet({
                instantUpload: false,
                uploadEnabled: true,
                terminationEnabled: true,
                uploadButtonInvisible: false,
                multiple: true,
                mode: "None",

                fileTypes:
                    "pdf,pptx,xlsx,xls,docx,doc,csv,jfif," +
                    "png,jpeg,jpg,txt,msg,mov,mp4",

                maxFileSize: 10,
                noDataText: "No files found.",
                noDataDescription:
                    "Drop files to upload, or use the Upload button.",

                toolbar: new OverflowToolbar({
                    content: [
                        new Title({
                            text: "Attachments:"
                        }),
                        new ToolbarSpacer()
                    ]
                }),

                afterItemAdded: function (oEvent) {
                    var oItem = oEvent.getParameter("item");
                    var oFile = oItem && oItem.getFileObject();

                    if (!oFile) {
                        return;
                    }

                    var aStaged =
                        oDraftModel.getProperty("/stagedFiles") || [];

                    if (aStaged.length >= MAX_FILES) {
                        oUploadSet.removeItem(oItem);
                        oItem.destroy();

                        MessageToast.show(
                            "Maximum " + MAX_FILES +
                            " files can be uploaded at once."
                        );
                        return;
                    }

                    aStaged = aStaged.slice();

                    aStaged.push({
                        name: oFile.name,
                        size: oFile.size,
                        oFileObject: oFile,
                        uploadSetItemId: oItem.getId()
                    });

                    oDraftModel.setProperty(
                        "/stagedFiles",
                        aStaged
                    );
                },

                afterItemRemoved: function (oEvent) {
                    var oItem = oEvent.getParameter("item");
                    var sItemId = oItem ? oItem.getId() : "";

                    var aStaged =
                        oDraftModel.getProperty("/stagedFiles") || [];

                    oDraftModel.setProperty(
                        "/stagedFiles",
                        aStaged.filter(function (oFile) {
                            return oFile.uploadSetItemId !== sItemId;
                        })
                    );
                },

                fileTypeMismatch: function () {
                    MessageToast.show(
                        "The selected file type is not supported."
                    );
                },

                fileSizeExceeded: function () {
                    MessageToast.show(
                        "Maximum file size is 10 MB."
                    );
                }
            });

            oUploadSet.addStyleClass("objectAttachmentUploadSet");

            var oCenteredForm = new HBox({
                width: "100%",
                justifyContent: "Center",
                items: [
                    new VBox({
                        width: "32rem",
                        items: [
                            new HBox({
                                width: "100%",
                                alignItems: "Center",
                                items: [
                                    new Label({
                                        text: "Document Title:",
                                        required: true,
                                        width: "9rem",
                                        textAlign: "End"
                                    }).addStyleClass("sapUiSmallMarginEnd"),

                                    oTitleInput.setLayoutData(
                                        new FlexItemData({
                                            growFactor: 1
                                        })
                                    )
                                ]
                            }).addStyleClass("sapUiTinyMarginBottom"),

                            new HBox({
                                width: "100%",
                                alignItems: "Center",
                                items: [
                                    new Label({
                                        text: "Document Type:",
                                        required: true,
                                        width: "9rem",
                                        textAlign: "End"
                                    }).addStyleClass("sapUiSmallMarginEnd"),

                                    oDocumentTypeSelect.setLayoutData(
                                        new FlexItemData({
                                            growFactor: 1
                                        })
                                    )
                                ]
                            }).addStyleClass("sapUiTinyMarginBottom"),

                            new HBox({
                                width: "100%",
                                alignItems: "Start",
                                items: [
                                    new Label({
                                        text: "Description:",
                                        required: true,
                                        width: "9rem",
                                        textAlign: "End"
                                    }).addStyleClass("sapUiSmallMarginEnd"),

                                    oNotesArea.setLayoutData(
                                        new FlexItemData({
                                            growFactor: 1
                                        })
                                    )
                                ]
                            })
                        ]
                    })
                ]
            });

            return new Dialog({
                title: "Add Attachment",
                titleAlignment: "Center",
                contentWidth: "44rem",
                contentHeight: "34rem",
                resizable: false,
                draggable: true,

                content: [
                    new VBox({
                        width: "100%",
                        items: [
                            oCenteredForm,

                            new MessageStrip({
                                text:
                                    "Maximum " + MAX_FILES +
                                    " files can be uploaded at once.",
                                type: "Information",
                                showIcon: true
                            })
                                .addStyleClass("sapUiSmallMarginTop")
                                .addStyleClass("sapUiTinyMarginBottom"),

                            oUploadSet
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],

                beginButton: new Button({
                    text: "Save",
                    type: "Accept",
                    icon: "sap-icon://accept",
                    press: function () {
                        that._onSubmitAttachmentDialog();
                    }
                }),

                endButton: new Button({
                    text: "Cancel",
                    type: "Reject",
                    icon: "sap-icon://decline",
                    press: function () {
                        oDraftModel.setProperty("/stagedFiles", []);
                        oDraftModel.setProperty("/documentTypeId", "");
                        oDraftModel.setProperty("/documentTypeText", "");
                        oDraftModel.setProperty("/documentTitle", "");
                        oDraftModel.setProperty("/notes", "");

                        that._oAddAttachmentDialog.close();
                    }
                }),

                afterClose: function (oEvent) {
                    oEvent.getSource().destroy();
                    that._oAddAttachmentDialog = null;
                }
            });
        },

        _downloadAttachmentFile: function (oAttachment) {
            if (
                !oAttachment ||
                !oAttachment.CMISD
            ) {
                MessageBox.error(
                    "Attachment information is unavailable."
                );

                return;
            }

            var oBusyDialog =
                new BusyDialog({
                    text: "Downloading..."
                });

            oBusyDialog.open();

            try {
                var sURL =
                    this._getCmisRootUrlPostGet(
                        "Get"
                    ) +
                    "?objectId=" +
                    encodeURIComponent(
                        oAttachment.CMISD
                    );

                var oXHR =
                    new XMLHttpRequest();

                oXHR.open(
                    "GET",
                    sURL
                );

                oXHR.responseType =
                    "blob";

                oXHR.onload = function () {
                    if (
                        oXHR.status < 400 &&
                        oXHR.response &&
                        oXHR.response.size > 0
                    ) {
                        var oA =
                            document.createElement(
                                "a"
                            );

                        oA.href =
                            window.URL
                                .createObjectURL(
                                    oXHR.response
                                );

                        oA.style.display =
                            "none";

                        oA.download =
                            oAttachment.ATTNM;

                        document.body
                            .appendChild(oA);

                        oA.click();

                        document.body
                            .removeChild(oA);

                        setTimeout(
                            function () {
                                window.URL
                                    .revokeObjectURL(
                                        oA.href
                                    );
                            },
                            250
                        );
                    } else {
                        MessageToast.show(
                            "Error in download"
                        );
                    }

                    oBusyDialog.close();
                };

                oXHR.onerror =
                    function () {
                        MessageToast.show(
                            "Error in download"
                        );

                        oBusyDialog.close();
                    };

                oXHR.send();

            } catch (oError) {
                console.error(
                    "Attachment download failed:",
                    oError
                );

                oBusyDialog.close();

                MessageBox.error(
                    "Error in download"
                );
            }
        },


        onOpenAddAttachment: function () {
            var oCtxIds =
                this._getAttachmentContextIds();

            if (
                oCtxIds.insId &&
                !this._canAddEditAttachments()
            ) {
                MessageToast.show(
                    "You are not authorized to add attachments for this inspection."
                );
                return;
            }

            var oDraftModel =
                this.getView().getModel("attachmentDraft");

            if (!oDraftModel) {
                this.initAttachmentsModel(
                    this.getView().getModel("object") ||
                    this.getView().getModel("inspection")
                );

                oDraftModel =
                    this.getView().getModel("attachmentDraft");
            }

            this._getAttachmentDocumentTypes()
                .then(function (aDocumentTypes) {

                    oDraftModel.setData({
                        uploadedBy:
                            this._getCurrentUserLabel(),
                        uploadedDate:
                            this._formatTodayDisplay(),
                        documentTypeId: "",
                        documentTypeText: "",
                        documentTypes: aDocumentTypes,
                        documentTitle: "",
                        notes: "",
                        stagedFiles: []
                    });

                    if (!this._oAddAttachmentDialog) {
                        this._oAddAttachmentDialog =
                            this._buildAddAttachmentDialog();

                        this.getView().addDependent(
                            this._oAddAttachmentDialog
                        );
                    }
                    if (this._oAddAttachmentDialog) {
                        var oUploadSet =
                            sap.ui.getCore().byId(
                                this._oAddAttachmentDialog.getId() +
                                "--attachmentUploadSet"
                            );
                    }

                    this._oAddAttachmentDialog.open();


                }.bind(this))
                .catch(function (oError) {
                    console.error(
                        "ADD ATTACHMENT DIALOG ERROR:",
                        oError
                    );

                    // MessageBox.error(
                    //     "Unable to open Add Attachment. Check console for details."
                    // );
                    MessageBox.error(
                        "Unable to load Document Types."
                    );
                });
        },

        _buildCreateRowAttachmentDialog: function () {
            var that = this;

            var aFileTypes = [
                "pdf", "pptx", "xlsx", "xls",
                "docx", "doc", "csv", "jfif",
                "png", "jpeg", "jpg", "txt",
                "msg", "mov", "mp4"
            ];

            // Selected file name
            var oFileName = new Text({
                text: "",
                wrapping: true,
                width: "100%"
            });

            var oFileIcon = new Icon({
                src: "sap-icon://document-text",
                size: "3rem"
            }).addStyleClass("sapUiSmallMarginEnd");

            // Original SAPUI5 UploadSet empty state
            var oUploadSet = new UploadSet({
                instantUpload: false,
                uploadEnabled: true,
                uploadButtonInvisible: false,
                multiple: false,
                mode: "None",

                fileTypes: aFileTypes.join(","),
                maxFileSize: 10,

                noDataText: "No files found.",
                noDataDescription:
                    'Drop files to upload, or use the "Upload" button.',

                toolbar: new OverflowToolbar({
                    content: [
                        new Title({
                            text: "Attachment:"
                        }),
                        new ToolbarSpacer()
                    ]
                }),

                afterItemAdded: function (oEvent) {
                    var oItem = oEvent.getParameter("item");
                    var oFile = oItem && oItem.getFileObject();

                    if (!oFile) {
                        return;
                    }

                    that._oPendingCreateRowFile = oFile;

                    oFileName.setText(oFile.name);
                    oFileName.setTooltip(oFile.name);

                    // Remove UploadSet item so its Pending/0%
                    // display is never shown.
                    oUploadSet.removeItem(oItem);
                    oItem.destroy();

                    fnUpdateDisplay();
                },

                fileTypeMismatch: function () {
                    MessageToast.show(
                        "The selected file type is not supported."
                    );
                },

                fileSizeExceeded: function () {
                    MessageToast.show(
                        "Maximum file size is 10 MB."
                    );
                }
            });

            // Pencil button to replace selected file
            var oReplaceUploader = new FileUploader({
                buttonOnly: true,
                buttonText: " ",
                icon: "sap-icon://edit",
                tooltip: "Replace attachment",
                sameFilenameAllowed: true,
                multiple: false,
                uploadOnChange: false,
                fileType: aFileTypes,
                maximumFileSize: 10,

                change: function (oEvent) {
                    var aFiles = oEvent.getParameter("files") || [];
                    var oFile = aFiles[0];

                    if (!oFile) {
                        return;
                    }

                    that._oPendingCreateRowFile = oFile;

                    oFileName.setText(oFile.name);
                    oFileName.setTooltip(oFile.name);

                    oReplaceUploader.setValue("");

                    fnUpdateDisplay();
                },

                typeMissmatch: function () {
                    MessageToast.show(
                        "The selected file type is not supported."
                    );
                },

                fileSizeExceed: function () {
                    MessageToast.show(
                        "Maximum file size is 10 MB."
                    );
                }
            });

            // Delete selected file
            var oDeleteButton = new Button({
                icon: "sap-icon://delete",
                type: "Transparent",
                tooltip: "Delete attachment",
                width: "3rem",
                height: "3rem",

                press: function () {
                    that._oPendingCreateRowFile = null;

                    oFileName.setText("");
                    oFileName.setTooltip("");

                    oReplaceUploader.setValue("");

                    fnUpdateDisplay();
                }
            });

            // Filename and icon
            var oFileDetails = new HBox({
                alignItems: "Center",
                items: [
                    oFileIcon,
                    oFileName
                ]
            });

            oFileDetails.setLayoutData(
                new FlexItemData({
                    growFactor: 1,
                    shrinkFactor: 1,
                    baseSize: "0%"
                })
            );
            // Edit and Delete actions
            var oFileActions = new HBox({
                alignItems: "Center",
                items: [
                    oReplaceUploader,
                    oDeleteButton
                ]
            });

            oFileActions.setLayoutData(
                new FlexItemData({
                    growFactor: 0,
                    shrinkFactor: 0
                })
            );

            // Selected file row
            var oSelectedFileRow = new HBox({
                width: "100%",
                alignItems: "Center",
                justifyContent: "SpaceBetween",
                visible: true,
                items: [
                    oFileDetails,
                    oFileActions
                ]
            }).addStyleClass("sapUiSmallMargin");

            // Keep a compact header when file is selected
            var oSelectedHeader = new OverflowToolbar({
                content: [
                    new Title({
                        text: "Attachment:"
                    }),
                    new ToolbarSpacer()
                ]
            });

            var oSelectedContainer = new VBox({
                width: "100%",
                visible: false,
                items: [
                    oSelectedHeader,
                    oSelectedFileRow
                ]
            });

            // Toggle between original empty state and file row
            function fnUpdateDisplay() {
                var bHasFile = !!that._oPendingCreateRowFile;

                oUploadSet.setVisible(!bHasFile);
                oSelectedContainer.setVisible(bHasFile);
            }

            // Store references for reset
            this._oCreateRowUploadSet = oUploadSet;
            this._oCreateRowFileName = oFileName;
            this._oCreateRowReplaceUploader = oReplaceUploader;
            this._oCreateRowSelectedContainer =
                oSelectedContainer;

            return new Dialog({
                title: "Attachment",
                titleAlignment: "Center",

                contentWidth: "40rem",
                contentHeight: "24rem",
                horizontalScrolling: false,
                verticalScrolling: false,

                resizable: false,
                draggable: true,

                content: [
                    new VBox({
                        width: "100%",
                        items: [
                            oUploadSet,
                            oSelectedContainer
                        ]
                    })
                ],

                beginButton: new Button({
                    text: "Add",
                    icon: "sap-icon://accept",
                    type: "Accept",

                    press: function () {
                        that._addCreateRowAttachment();
                    }
                }),

                endButton: new Button({
                    text: "Cancel",
                    icon: "sap-icon://decline",
                    type: "Reject",

                    press: function () {
                        that._oCreateRowAttachmentDialog.close();
                    }
                }),

                afterClose: function () {
                    that._resetCreateRowAttachmentDialog();
                }
            });
        },
        _postCreateAttachmentPayload: function (iInsId, iDocumentTypeId, sDocTitle, sNotes, aAttachments, fnDone, bSkipSummary) {
            var oODataModel = this.getOwnerComponent().getModel();
            var sDate = this._getSubmissionDate();
            var sTime = this._getSubmissionTime();
            var sTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Toronto";

            var oInnerPayload = {
                SkipSummary: bSkipSummary === true,
                AttachmentDetails: {
                    ATBID: 0,
                    INSID: Number(iInsId),
                    DOCTY: Number(iDocumentTypeId),
                    DOCTI: sDocTitle,
                    DDESC: sNotes,
                    SUBDT: sDate,
                    SUBTI: sTime,
                    TIMZO: sTimeZone,
                    Attachments: aAttachments.map(function (oAtt) {
                        return {
                            ATTID: 0,
                            CMISD: oAtt.CMISD,
                            ATTNM: oAtt.ATTNM,
                            ATUNI: oAtt.ATUNI,
                            ATTPE: 140,
                            APPID: 138,
                            ATSIZ: Number(oAtt.ATSIZ || 0),
                            SUBDT: sDate,
                            SUBTI: sTime,
                            TIMZO: sTimeZone,
                            ISDEL: 0
                        };
                    })
                }
            };

            oODataModel.create("/R9tWp4Kv7Mz2Js8D", {
                PAYLOAD: JSON.stringify(oInnerPayload)
            }, {
                success: function (oData) {
                    var iRecordId = 0;
                    try {
                        var oParsed = typeof oData.R9tWp4Kv7Mz2Js8D === "string"
                            ? JSON.parse(oData.R9tWp4Kv7Mz2Js8D)
                            : oData.R9tWp4Kv7Mz2Js8D;
                        iRecordId = oParsed && oParsed.RecordId ? Number(oParsed.RecordId) : 0;
                    } catch (e) { /* ignore parse error */ }
                    if (fnDone) {
                        fnDone(iRecordId);
                    }
                },
                error: function (oErr) {
                    //BusyIndicator.hide();
                    MessageBox.error("Failed to save attachment metadata.");

                    console.error("Create attachment OData error:", oErr);
                }
            });
        },

        // 17. Query attachment: GET /bX5nL8Hy1Qk3Wc6M(PARAMID=5)/Set?$expand=G7mK2xQp9Vr4Ns8T
        loadAttachments: function (
            vInspectionId,
            oTargetModel
        ) {
            var oODataModel =
                this.getOwnerComponent().getModel();

            var oModel =
                oTargetModel ||
                this.getView().getModel("object") ||
                this.getView().getModel("inspection");

            if (
                !oODataModel ||
                !oModel ||
                !vInspectionId
            ) {
                return;
            }

            oODataModel.read(
                "/bX5nL8Hy1Qk3Wc6M(PARAMID=" +
                vInspectionId +
                ")/Set",
                {
                    urlParameters: {
                        "$expand":
                            "G7mK2xQp9Vr4Ns8T"
                    },

                    success: function (oData) {
                        var aTabs =
                            (oData && oData.results) ||
                            [];

                        var aRows = [];

                        aTabs.forEach(
                            function (oTab) {
                                var aFiles =
                                    (
                                        oTab.G7mK2xQp9Vr4Ns8T &&
                                        oTab.G7mK2xQp9Vr4Ns8T.results
                                    ) || [];

                                /*
                                 * ONE document = ONE table row.
                                 * All physical files belonging
                                 * to the document stay in files[].
                                 */
                                aRows.push({
                                    ATBID:
                                        oTab.ATBID,

                                    INSID:
                                        oTab.INSID,

                                    documentTypeId:
                                        Number(
                                            oTab.DOCTY ||
                                            0
                                        ),

                                    documentTypeText:
                                        oTab.DOC_TYPE ||
                                        "",

                                    documentTitle:
                                        oTab.DOCTI ||
                                        "",

                                    notes:
                                        oTab.DDESC ||
                                        "",

                                    uploadedBy:
                                        oTab.CHNBY ||
                                        "",

                                    uploadedDate:
                                        this
                                            ._formatAttachmentDisplayDate(
                                                oTab.CHNDT
                                            ),

                                    files:
                                        aFiles.map(
                                            function (
                                                oFile
                                            ) {
                                                return {
                                                    ATBID:
                                                        oTab.ATBID,

                                                    ATTID:
                                                        oFile.ATTID,

                                                    INSID:
                                                        oTab.INSID ||
                                                        oFile.INSID,

                                                    CMISD:
                                                        oFile.CMISD,

                                                    ATTNM:
                                                        oFile.ATTNM,

                                                    ATUNI:
                                                        oFile.ATUNI,

                                                    ATTPE:
                                                        oFile.ATTPE,

                                                    APPID:
                                                        oFile.APPID,

                                                    ATSIZ:
                                                        oFile.ATSIZ
                                                };
                                            }
                                        ),

                                    attachmentCount:
                                        aFiles.length
                                });
                            }.bind(this)
                        );

                        oModel.setProperty(
                            "/attachments",
                            aRows
                        );
                    }.bind(this),

                    error: function (oErr) {
                        console.error(
                            "Failed to query attachments:",
                            oErr
                        );

                        oModel.setProperty(
                            "/attachments",
                            []
                        );
                    }
                }
            );
        },

        canDeleteAttachment: function (
            oAttachment
        ) {
            var oObjectModel =
                this.getView().getModel("object");

            /*
            * Create Inspection attachments are staged only.
            * They may be removed before creation.
            */
            if (!oObjectModel) {
                return true;
            }

            var oAuthorization =
                oObjectModel.getProperty(
                    "/authorization"
                ) || {};

            var oCapabilities =
                oAuthorization.capabilities || {};

            if (
                oCapabilities.deleteAnyAttachment
            ) {
                return true;
            }

            if (
                oCapabilities.deleteOwnAttachment
            ) {
                var fnNormalize =
                    typeof this.normalizeUpi ===
                        "function"
                        ? this.normalizeUpi.bind(this)
                        : function (vValue) {
                            return String(
                                vValue || ""
                            )
                                .trim()
                                .toLowerCase();
                        };

                var sCurrentUserUpi =
                    fnNormalize(
                        oAuthorization.currentUserUpi
                    );

                var sUploadedBy =
                    fnNormalize(
                        oAttachment.uploadedBy ||
                        oAttachment.CHNBY
                    );

                return Boolean(
                    sCurrentUserUpi &&
                    sUploadedBy &&
                    sCurrentUserUpi ===
                    sUploadedBy
                );
            }

            return false;
        },

        // 19. Delete attachment: POST /Zp8Vr2Mw5Kx4Qs7J
        onDeleteAttachment: function (oEvent) {
            // if (!this._canAddEditAttachments()) {
            //     MessageToast.show("You are not authorized to remove attachments for this inspection.");
            //     return;
            // }

            var oCtx = oEvent.getSource().getBindingContext("object") || oEvent.getSource().getBindingContext("inspection");
            if (!oCtx) {
                return;
            }
            var oRow = oCtx.getObject();

            /*
            * Existing attachment:
            * enforce deleteAnyAttachment or deleteOwnAttachment.
            *
            * Staged Create Inspection files have no ATBID and
            * can be removed before the inspection is created.
            */
            if (
                oRow.ATBID &&
                !this.canDeleteAttachment(oRow)
            ) {
                MessageToast.show(
                    "You are not authorized to delete this attachment."
                );

                return;
            }
            var sPath = oCtx.getPath();
            var iIndex = parseInt(sPath.split("/").pop(), 10);
            var oModel = oCtx.getModel();
            var aList = (oModel.getProperty("/attachments") || []).slice();

            if (!oRow.ATBID) {
                if (!isNaN(iIndex) && iIndex > -1) {
                    aList.splice(iIndex, 1);
                    oModel.setProperty("/attachments", aList);
                    oModel.updateBindings(true);

                    /*
                     * Create Inspection only:
                     * shrink the GridTable to the number of
                     * attachment rows currently present.
                     */
                    // var oTable =
                    //     this.byId("createInspectionAttachmentsTable");

                    // if (oTable && oTable.getRowMode()) {
                    //     oTable.getRowMode().setRowCount(
                    //         Math.max(1, Math.min(aList.length, 10))
                    //     );
                    // }
                }

                return;
            }

            var oODataModel = this.getOwnerComponent().getModel();
            var oDeletePayload = {
                PAYLOAD: JSON.stringify({
                    AttachmentDetails: {
                        ATBID: Number(oRow.ATBID)
                    }
                })
            };
            //BusyIndicator.show(0);
            oODataModel.create("/Zp8Vr2Mw5Kx4Qs7J", oDeletePayload, {
                success: function () {
                    //BusyIndicator.hide();
                    if (!isNaN(iIndex) && iIndex > -1) {
                        aList.splice(iIndex, 1);
                        oModel.setProperty("/attachments", aList);
                    }
                    MessageToast.show("Attachments are deleted successfully.");
                },
                error: function (oErr) {
                    //BusyIndicator.hide();
                    MessageBox.error("Failed to delete attachment.");
                    console.error("Delete attachment error:", oErr);
                }
            });
        },

        getCreateAttachmentRowCount: function (aAttachments) {
            var iRowCount =
                Array.isArray(aAttachments)
                    ? aAttachments.length
                    : 0;

            /*
             * Keep one compact row for the No Data state,
             * then grow with each actual attachment row,
             * up to the Create Inspection limit of 10.
             */
            return Math.max(
                1,
                Math.min(iRowCount, 10)
            );
        },


        // --------------------------------------- Download Documents - START ---------------------------------------
        onPressDownloadAttachments: function (oEvent) {
            var that = this;
            try {
                var oBusyDialog = new BusyDialog({
                    text: "Downloading..."
                });
                oBusyDialog.open();

                var oCtx = oEvent.getSource().getBindingContext("object") || oEvent.getSource().getBindingContext("inspection");
                var oDownlaodAttach = oCtx && oCtx.getObject();
                var sURL = this._getCmisRootUrlPostGet("Get") + "?objectId=" + oDownlaodAttach.CMISD;

                var oXHR = new XMLHttpRequest();
                oXHR.open("GET", sURL);
                oXHR.responseType = "blob";
                oXHR.onload = function () {
                    if (oXHR.status < 400 && oXHR.response && oXHR.response.size > 0) {
                        var sFilenameFromServer = oDownlaodAttach.ATTNM;
                        if (sap.ui.Device.browser.msie) {
                            window.navigator.msSaveOrOpenBlob(oXHR.response, sFilenameFromServer);
                        } else {
                            var oA = document.createElement("a");
                            oA.href = window.URL.createObjectURL(oXHR.response);
                            oA.style.display = "none";
                            oA.download = sFilenameFromServer;
                            document.body.appendChild(oA);
                            oA.click();
                            document.body.removeChild(oA);
                            setTimeout(function () {
                                window.URL.revokeObjectURL(oA.href);
                            }, 250);
                        }
                        oBusyDialog.close();
                    } else {
                        MessageToast.show("Error in download");
                        oBusyDialog.close();
                    }
                };
                oXHR.onerror = function (err) {
                    console.error("Download error:", err);
                    MessageToast.show("Error in download");
                    oBusyDialog.close();
                };
                oXHR.send();
            } catch (err) {
                MessageBox.error("Error in download");
                oBusyDialog.close();
            }
        }
        // --------------------------------------- Download Documents - END ---------------------------------------
    };
});