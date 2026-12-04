sap.ui.define([
    "sap/m/SelectDialog",
    "sap/m/StandardListItem",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox"
], function (
    SelectDialog,
    StandardListItem,
    Filter,
    FilterOperator,
    MessageBox
) {
    "use strict";

    return {

        _loadBuildingMasterData: function () {
            var oModel = this.getOwnerComponent().getModel();
            var oInspectionModel = this.getView().getModel("inspection");

            oInspectionModel.setProperty("/ui/busy", true);

            oModel.read("/zXqW4bEf7Rp2LsKd", {
                filters: [
                    new Filter(
                        "ISACT",
                        FilterOperator.EQ,
                        0
                    )
                ],

                success: function (oResponse) {
                    var aBuildings = (oResponse.results || []).map(function (oItem) {
                        return {
                            id: oItem.BULID,
                            code: oItem.BULCD,
                            name: oItem.BDESC,
                            region: oItem.RGNCD || "",
                            regionName: oItem.REGON || "",
                            regionCode: oItem.RGNCD || "",
                            regionId: Number(oItem.REGID) || 0,
                            regionCode: oItem.RGNCD,
                            country: oItem.COCIY,
                            countryId: oItem.CCOID,
                            city: oItem.BLCTY,
                            floor: oItem.BLFLR,
                            area: oItem.BLGRS,
                            occupancy: oItem.BLOCU
                        };
                    });

                    oInspectionModel.setProperty("/buildings", aBuildings);
                    oInspectionModel.setProperty("/ui/busy", false);
                },

                error: function (oError) {
                    oInspectionModel.setProperty("/ui/busy", false);

                    MessageBox.error(
                        "Unable to load Building Master data."
                    );

                    console.error(oError);
                }
            });
        },

        onBuildingValueHelp: function () {
            var oDialog = new SelectDialog({
                title: "Building",
                searchPlaceholder: "Search building code or description",

                items: {
                    path: "inspection>/buildings",
                    template: new StandardListItem({
                        title: "{inspection>code}",
                        description: "{inspection>name}",
                        info: "{inspection>city}"
                    })
                },

                liveChange: function (oEvent) {
                    this._filterBuildingDialog(oEvent);
                }.bind(this),

                search: function (oEvent) {
                    this._filterBuildingDialog(oEvent);
                }.bind(this),

                confirm: function (oEvent) {
                    var oItem = oEvent.getParameter("selectedItem");

                    if (oItem) {
                        this._setSelectedBuilding(
                            oItem.getBindingContext("inspection").getObject()
                        );
                    }
                }.bind(this)
            });

            oDialog.addStyleClass("centeredSelectDialogTitle");

            this.getView().addDependent(oDialog);
            oDialog.open();
        },

        _filterBuildingDialog: function (oEvent) {
            var sValue = oEvent.getParameter("value") || "";
            var oBinding = oEvent.getSource().getBinding("items");

            if (!oBinding) {
                return;
            }

            if (!sValue.trim()) {
                oBinding.filter([]);
                return;
            }

            oBinding.filter([
                new Filter({
                    filters: [
                        new Filter("code", FilterOperator.Contains, sValue),
                        new Filter("name", FilterOperator.Contains, sValue),
                        new Filter("city", FilterOperator.Contains, sValue)
                    ],
                    and: false
                })
            ]);
        },

        _setSelectedBuilding: function (oBuilding) {
            var oModel = this.getView().getModel("inspection");

            oModel.setProperty("/form/buildingId", oBuilding.id);
            oModel.setProperty("/form/buildingCode", oBuilding.code);
            oModel.setProperty("/form/buildingName", oBuilding.name);
            oModel.setProperty("/form/region", oBuilding.region);
            oModel.setProperty("/form/regionId", oBuilding.regionId);
            oModel.setProperty("/form/country", oBuilding.country);
            oModel.setProperty("/form/countryId", oBuilding.countryId);
            oModel.setProperty("/form/city", oBuilding.city);
            oModel.setProperty("/form/floor", oBuilding.floor);
            oModel.setProperty("/form/area", oBuilding.area);
            oModel.setProperty("/form/buildingOccupancy", oBuilding.occupancy);

            oModel.setProperty(
                "/validation/buildingCodeState",
                "None"
            );

            oModel.setProperty(
                "/validation/buildingCodeText",
                ""
            );

            this._loadHsfpInspectorsByCountry(oBuilding.countryId);

            // this._filterHsfpInspectors(oBuilding.country, oBuilding.countryId);
            var vPreviousCountryId = oModel.getProperty("/form/countryId");

            if (String(vPreviousCountryId) !== String(oBuilding.countryId)) {
                oModel.setProperty("/form/assignedHsfpInspector", "");
                oModel.setProperty("/form/assignedHsfpInspectorId", "");
            }

            this._loadHsfpInspectorsByCountry(oBuilding.countryId);
        },

        onBuildingSuggest: function (oEvent) {
            var sValue = oEvent.getParameter("suggestValue") || "";

            var oModel = this.getView().getModel("inspection");

            var aBuildings = oModel.getProperty("/buildings") || [];

            var sSearch = sValue.toLowerCase();

            var aResults = aBuildings.filter(function (oBuilding) {
                return (
                    (oBuilding.code || "").toLowerCase().includes(sSearch) ||
                    (oBuilding.name || "").toLowerCase().includes(sSearch) ||
                    (oBuilding.city || "").toLowerCase().includes(sSearch)
                );
            });

            oModel.setProperty(
                "/buildingSuggestions",
                aResults.slice(0, 30)
            );
        },

        onBuildingSuggestionSelected: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (!oSelectedItem) {
                return;
            }
            var sId = oSelectedItem.getKey();
            var oModel = this.getView().getModel("inspection");
            var aBuildings = oModel.getProperty("/buildings") || [];
            var oBuilding = aBuildings.find(function (oItem) {
                return String(oItem.id) === String(sId);
            });
            if (oBuilding) {
                this._setSelectedBuilding(oBuilding);
            }
        }

    };
});