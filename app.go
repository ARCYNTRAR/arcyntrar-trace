package main

import (
	"context"
	"syscall"
	"unsafe"
)

// App struct
type App struct {
	ctx context.Context
}

// NewApp creates a new App struct
func NewApp() *App {
	return &App{}
}

// startup is called when the app starts
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// DriveInfo define el DTO estructurado con tipos nativos para TypeScript
type DriveInfo struct {
	Letter      string  `json:"letter"`
	TotalSpace  uint64  `json:"totalSpace"`
	FreeSpace   uint64  `json:"freeSpace"`
	UsedSpace   uint64  `json:"usedSpace"`
	UsedPercent float64 `json:"usedPercent"`
}

// GetDrives lee las unidades lógicas montadas en Windows de manera nativa e hiper-optimizada
func (a *App) GetDrives() ([]DriveInfo, error) {
	var drives []DriveInfo

	kernel32 := syscall.MustLoadDLL("kernel32.dll")
	getLogicalDriveStrings := kernel32.MustFindProc("GetLogicalDriveStringsW")
	getDiskFreeSpaceEx := kernel32.MustFindProc("GetDiskFreeSpaceExW")

	buffer := make([]uint16, 254)
	r1, _, err := getLogicalDriveStrings.Call(uintptr(len(buffer)), uintptr(unsafe.Pointer(&buffer[0])))
	if r1 == 0 {
		return nil, err
	}

	var currentDrive []uint16
	for _, v := range buffer {
		if v == 0 {
			if len(currentDrive) == 0 {
				break
			}
			driveStr := syscall.UTF16ToString(currentDrive)
			currentDrive = []uint16{}

			var freeBytesAvailable, totalNumberOfBytes, totalNumberOfFreeBytes uint64
			drivePtr, _ := syscall.UTF16PtrFromString(driveStr)

			r, _, _ := getDiskFreeSpaceEx.Call(
				uintptr(unsafe.Pointer(drivePtr)),
				uintptr(unsafe.Pointer(&freeBytesAvailable)),
				uintptr(unsafe.Pointer(&totalNumberOfBytes)),
				uintptr(unsafe.Pointer(&totalNumberOfFreeBytes)),
			)

			// Solo agregamos unidades válidas y activas (evita lectores de tarjetas o CD vacíos)
			if r != 0 && totalNumberOfBytes > 0 {
				usedBytes := totalNumberOfBytes - totalNumberOfFreeBytes
				usedPercent := (float64(usedBytes) / float64(totalNumberOfBytes)) * 100

				drives = append(drives, DriveInfo{
					Letter:      driveStr,
					TotalSpace:  totalNumberOfBytes,
					FreeSpace:   totalNumberOfFreeBytes,
					UsedSpace:   usedBytes,
					UsedPercent: usedPercent,
				})
			}
		} else {
			currentDrive = append(currentDrive, v)
		}
	}

	return drives, nil
}

// domReady is called after the front-end dom has been loaded
func (a *App) domReady(ctx context.Context) {
	// Aquí puedes meter lógica cuando la interfaz esté lista
}

// beforeClose is called when the application is about to quit
func (a *App) beforeClose(ctx context.Context) (prevent bool) {
	return false
}

// shutdown is called at application termination
func (a *App) shutdown(ctx context.Context) {
	// Lógica de limpieza al cerrar la app
}