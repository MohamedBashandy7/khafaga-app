
import { ipcMain } from "electron"
import type { WebContents, WebFrameMain } from "electron"
import { getUIPath } from "./pathResolver.js"
import { fileURLToPath } from "url"
import path from "path"

export function isDev(): boolean {
    return process.env.NODE_ENV === "development"
}

export function ipcHandle<Key extends keyof EventPayloadMapping, Args extends unknown[] = []>(
    channel: Key,
    handler: (...args: Args) => Promise<EventPayloadMapping[Key]>
) {
    ipcMain.handle(channel, (event, ...args) => {
        if (!event.senderFrame) {
            throw new Error("Invalid frame: senderFrame is null")
        }

        if (event.senderFrame !== event.sender.mainFrame) {
            throw new Error("Invalid frame: IPC must come from the main frame")
        }

        validationEventFrame(event.senderFrame)

        return handler(...(args as Args))
    })
}

export function ipWebContentsSend<Key extends keyof EventPayloadMapping>(
    channel: Key,
    webContents: WebContents,
    payload: EventPayloadMapping[Key]
) {
    webContents.send(channel, payload)
}

export function validationEventFrame(frame: WebFrameMain) {
    let frameUrl: URL

    try {
        frameUrl = new URL(frame.url)
    } catch {
        throw new Error("Invalid frame URL")
    }

    if (
        isDev() &&
        frameUrl.protocol === "http:" &&
        frameUrl.hostname === "localhost" &&
        frameUrl.port === "5123"
    ) {
        return
    }

    if (frameUrl.protocol !== "file:") {
        throw new Error("Invalid frame URL")
    }

    let actualPath: string

    try {
        actualPath = path.resolve(fileURLToPath(frameUrl))
    } catch {
        throw new Error("Invalid frame URL")
    }

    const expectedPath = path.resolve(getUIPath())

    const normalizePath = (value: string) =>
        process.platform === "win32"
            ? value.toLowerCase()
            : value

    if (normalizePath(actualPath) !== normalizePath(expectedPath)) {
        throw new Error("Invalid frame URL")
    }
}
