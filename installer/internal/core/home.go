package core

import (
	"embed"
	"fmt"
	"os"
	"path/filepath"
)

const homeScript = "zen-home.uc.js"

//go:embed zen-home/* zen-home.uc.js
var homeAssets embed.FS

// Only manage bundled files. Never recursively remove user content.
func syncHome(chrome string, uninstall bool, log Logger) error {
	entries, err := homeAssets.ReadDir("zen-home")
	if err != nil {
		return err
	}
	dir := filepath.Join(chrome, "zen-home")
	marker := filepath.Join(dir, ".ctrl-tab-zen")
	script := filepath.Join(chrome, "JS", homeScript)
	if !fileExists(marker) {
		if uninstall {
			return nil
		}
		if dirExists(dir) || fileExists(script) {
			return fmt.Errorf("existing Zen Home files found in %s. Move them aside before installing", chrome)
		}
		if err := os.MkdirAll(dir, 0755); err != nil {
			return err
		}
		if err := os.WriteFile(marker, []byte("Zen Home"), 0644); err != nil {
			return err
		}
	}
	for _, entry := range entries {
		name := "zen-home/" + entry.Name()
		dest := filepath.Join(chrome, name)
		if uninstall {
			err = removeFile(dest, log)
		} else {
			err = copyAsset(homeAssets, name, dest, log)
		}
		if err != nil {
			return err
		}
	}
	if uninstall {
		if err := removeFile(script, log); err != nil {
			return err
		}
		if err := removeFile(marker, log); err != nil {
			return err
		}
		_ = os.Remove(filepath.Join(chrome, "zen-home"))
		return nil
	}
	return copyAsset(homeAssets, homeScript, script, log)
}
