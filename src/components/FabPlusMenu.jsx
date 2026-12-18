import { Box, Fab, Menu, MenuItem, Typography } from "@mui/material";
import DriveFolderUploadOutlinedIcon from "@mui/icons-material/DriveFolderUploadOutlined";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import { useState, useContext, useEffect } from "react";
import { doI18n } from "pankosmia-lib/i18n";
import { getJson, postEmpty } from "pankosmia-lib/http";
import {
  i18nContext,
  netContext,
  debugContext,
  clientConfigContext,
  PanDialogInternetRequired,
} from "pankosmia-rcl";
import ImportBurrito from "./ImportBurrito";

const DOWNLOAD_URL = "/clients/download";

function FabPlusMenu({ clientInterfaces, reposModCount, setReposModCount }) {
  const { i18nRef } = useContext(i18nContext);
  const { enabledRef } = useContext(netContext);
  const { debugRef } = useContext(debugContext);
  const [importAnchorEl, setImportAnchorEl] = useState(null);
  const [createAnchorEl, setCreateAnchorEl] = useState(null);
  const [importBurritoAnchorEl, setImportBurritoAnchorEl] = useState(null);
  const importBurritoOpen = Boolean(importBurritoAnchorEl);
  const { clientConfigRef } = useContext(clientConfigContext);

  // Download needs internet: when offline, ask first, switch the app online
  // on Accept, then go
  const [internetRequired, setInternetRequired] = useState(false);
  const [productName, setProductName] = useState("");

  useEffect(() => {
    getJson("/api/version")
      .then((data) => setProductName(data.json.product_name))
      .catch((err) => console.error("Error :", err));
  }, []);

  const handleImportClose = () => {
    setImportAnchorEl(null);
  };

  const handleCreateClose = () => {
    setCreateAnchorEl(null);
  };

  const goToDownload = () => {
    setImportAnchorEl(null);
    if (enabledRef.current) {
      window.location.href = DOWNLOAD_URL;
    } else {
      setInternetRequired(true);
    }
  };

  const handleInternetAccepted = async () => {
    const response = await postEmpty("/api/net/enable", debugRef.current);
    if (response?.ok !== false) window.location.href = DOWNLOAD_URL;
  };

  // Use this to set "Biblical Text" as the first item.
  const matchPart = "/createDocument/textTranslation";

  const createItems = (() => {
    if (!clientInterfaces) return [];

    const all = Object.entries(clientInterfaces).flatMap(([category, cv]) =>
      Object.values(cv?.endpoints || {}).flatMap((ev) =>
        (ev?.create_document || []).map((doc) => ({
          category,
          label: doI18n(doc.label, i18nRef.current),
          url: "/clients/" + category + "#" + doc.url,
        })),
      ),
    );

    // move "Biblical Text" to the front if present
    const idx = all.findIndex(
      (i) => i.url === matchPart || i.url.includes(matchPart),
    );
    if (idx > -1) all.unshift(all.splice(idx, 1)[0]);

    return all;
  })();
  const internetAccess =
    clientConfigRef.current["_global"]
      ?.find((e) => e.id === "internetConfig")
      ?.fields.find((e) => e.id === "internetConnectionAccess")?.value ?? true;
  return (
    <>
      <Box>
        <Fab
          variant="extended"
          color="primary"
          size="small"
          aria-label={doI18n("pages:content:import", i18nRef.current)}
          onClick={(event) => setImportAnchorEl(event.currentTarget)}
        >
          <DriveFolderUploadOutlinedIcon sx={{ mr: 1 }} />
          <Typography variant="body2">
            {doI18n("pages:content:import", i18nRef.current)}
          </Typography>
        </Fab>
        <Menu
          id="grouped-menu"
          anchorEl={importAnchorEl}
          open={!!importAnchorEl}
          onClose={handleImportClose}
        >
          {internetAccess && (
            <MenuItem onClick={goToDownload}>
              {doI18n("pages:content:download_content", i18nRef.current)}
            </MenuItem>
          )}
          <MenuItem
            onClick={(event) => {
              setImportBurritoAnchorEl(event.currentTarget);
              setImportAnchorEl(null);
            }}
          >
            {doI18n("pages:content:import_content", i18nRef.current)}
          </MenuItem>
        </Menu>
        <Fab
          variant="extended"
          color="primary"
          size="small"
          aria-label={doI18n("pages:content:fab_create", i18nRef.current)}
          onClick={(event) => setCreateAnchorEl(event.currentTarget)}
          sx={{ ml: 2 }}
        >
          <CreateNewFolderOutlinedIcon sx={{ mr: 1 }} />
          <Typography variant="body2">
            {doI18n("pages:content:fab_create", i18nRef.current)}
          </Typography>
        </Fab>
        <Menu
          id="grouped-menu"
          anchorEl={createAnchorEl}
          open={!!createAnchorEl}
          onClose={handleCreateClose}
        >
          {createItems.map((item) => (
            <MenuItem
              key={item.url}
              onClick={() => (window.location.href = item.url)}
            >
              {item.label}
            </MenuItem>
          ))}
        </Menu>
        <ImportBurrito
          open={importBurritoOpen}
          closeFn={() => setImportBurritoAnchorEl(null)}
          reposModCount={reposModCount}
          setReposModCount={setReposModCount}
        />
        <PanDialogInternetRequired
          internetRequired={internetRequired}
          setInternetRequired={setInternetRequired}
          ActionButton={handleInternetAccepted}
          nameProduct={productName}
        />
      </Box>
    </>
  );
}

export default FabPlusMenu;
