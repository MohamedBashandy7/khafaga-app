
import { useContext } from "react"
import {
    MaintenanceStatusesContext,
    type MaintenanceStatusesContextType
} from "../Providers/MaintenanceStatuses/MaintenanceStatusesContext"

export function useMaintenanceStatuses(): MaintenanceStatusesContextType {
    return useContext(MaintenanceStatusesContext)
}
