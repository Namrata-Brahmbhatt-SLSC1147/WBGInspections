sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/Device"
], 
function (JSONModel, Device) {
    "use strict";

    return {
        /**
         * Provides runtime information for the device the UI5 app is running on as a JSONModel.
         * @returns {sap.ui.model.json.JSONModel} The device model.
         */
        createDeviceModel: function () {
            var oModel = new JSONModel(Device);
            oModel.setDefaultBindingMode("OneWay");
            return oModel;
        },

        createInspectionModel: function () {
            var oData = {
                form: {
                    inspectionId: "",
                    fiscalYear: "",
                    inspectionType: "",
                    facilitiesSubType: "",
                    missionCode: "",
                    inspectionDate: "",
                    dueDate: "",
                    objectives: "",
                    comments: "",

                    buildingId: "",
                    buildingCode: "",
                    buildingName: "",
                    buildingSuggestions: [],
                    buildings: [],
                    region: "",
                    regionId: "",
                    country: "",
                    city: "",
                    floor: "",
                    area: "",
                    buildingOccupancy: "",
                

                    hsdInspectorId: "",
                    hsdInspectorName: "",
                    hsdInspectorEmail: "",

                    includeHsfp: false,
                    hsfpInspectorId: "",
                    hsfpInspectorName: "",
                    hsfpInspectorEmail: "",

                    createdDate: "",
                    createdTime: "",
                    createdBy: "",
                    createdById: "",
                    coordinator: "",
                    coordinators: [],
                    status: "Open",

                    assignTo: "",
                    assignToIndex: -1,

                    assignedHsdInspector: "",
                    assignedHsfpInspector: "",
                    additionalHsdInspector: "",

                    countryId: "",
                    assignedHsdInspectorId: "",
                    assignedHsfpInspectorId: "",
                    additionalHsdInspectorId: "",

                    staffUPI: "",
                    staffEmail: "",
                    staffPositionTitle: "",
                    staffDutyStation: "",
                    staffVP: "",
                    staffUnit: ""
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
                },
                
                masterDropdowns: {},
                inspectionTypes: [],
                facilitiesSubTypes: [],
                
                hsdStaff: [],
                hsdSuggestions: [],
                hsfpStaff: [],
                filteredHsfpStaff: [],
                hsfpSuggestions: [],

                ui: {
                    busy: false,
                    editable: true
                }
            };

            var oModel = new JSONModel(oData);
            oModel.setDefaultBindingMode("TwoWay");

            return oModel;
        }
    };

});