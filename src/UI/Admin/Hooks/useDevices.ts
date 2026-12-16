import { useContext } from "react"
import {
    DevicesContext,
    type DevicesContextType
} from "../Providers/Devices/DevicesContext"

export function useDevices(): DevicesContextType {
    return useContext(DevicesContext)
}