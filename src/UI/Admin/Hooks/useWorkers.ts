
import { useContext } from "react"
import {
    WorkersContext,
    type WorkersContextType
} from "../Providers/Workers/WorkersContext"

export function useWorkers(): WorkersContextType {
    return useContext(WorkersContext)
}
