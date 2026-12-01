sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";

    return Controller.extend("sls.wbg.ins.slsinswbginsptlall.controller.App", {
        onInit: function () {
            var oApp = this.byId("app");
            var oWorklistView = this.byId("worklistView");
            if (oApp && oWorklistView) {
                oApp.setInitialPage(oWorklistView.getId());
            }
        },

        showCreateInspection: function () {
            var oApp = this.byId("app");
            var oCreateView = this.byId("createInspectionView");
            if (oApp && oCreateView) {
                oApp.to(oCreateView.getId());
            }
        },

        showWorklist: function (bRefreshList) {
            var oApp = this.byId("app");
            var oWorklistView = this.byId("worklistView");
            if (oApp && oWorklistView) {
                oApp.to(oWorklistView.getId());
                if (bRefreshList && oWorklistView.getController() && oWorklistView.getController()._loadInspections) {
                    oWorklistView.getController()._loadInspections();
                }
            }
        }
    });
});