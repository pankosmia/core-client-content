import {
  Box,
  Fab,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Typography,
  useMediaQuery,
} from "@mui/material";

import { useTheme } from "@mui/material/styles";

import AddIcon from "@mui/icons-material/Add";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

import { getJson } from "pankosmia-lib/http";
import { doI18n } from "pankosmia-lib/i18n";
import {
  PanMenuWrapper,
  i18nContext,
  debugContext,
  PanListTable,
  SelectRessourcesHeader,
  FullPageLayout,
} from "pankosmia-rcl";

import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Grid } from "@mui/system";

import ContentRowButtonPlusMenu from "../ContentRowButtonPlusMenu"; // adjust the path

export default function ContentTable() {
  const [summaries, setSummaries] = useState(null);
  // filtered list, reported by SelectRessourcesHeader
  const [filtered, setFiltered] = useState([]);
  const { i18nRef } = useContext(i18nContext);
  const { debugRef } = useContext(debugContext);
  const t = (key) => doI18n(key, i18nRef.current);

  // Bumped by the row menu after copy / archive / delete… → reload the list
  const [reposModCount, setReposModCount] = useState(0);
  // Needed by the row menu (export, new book, version manager…)
  const [clientInterfaces, setClientInterfaces] = useState(null);
  const [clientConfig, setClientConfig] = useState(null);

  // Below "sm": FAB floats at the bottom of the list, medium size.
  // From "sm" up: FAB sits in the header, large size.
  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down("sm"));

  // Add menu (New / Import / Download)
  const [addMenuAnchor, setAddMenuAnchor] = useState(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const openAddMenu = (event) => {
    setAddMenuAnchor(event.currentTarget);
    setAddMenuOpen(true);
  };

  // Close the menu, then run the chosen action
  const runAddAction = (action) => () => {
    setAddMenuOpen(false);
    action?.();
  };

  // Local resources
  useEffect(() => {
    async function getSummaries() {
      let sum = await getJson("/api/burrito/metadata/summaries");
      if (sum.ok) {
        setSummaries(
          Object.entries(sum.json).map(([path, content]) => ({
            ...content,
            local_path: path,
          })),
        );
      }
    }
    getSummaries();
  }, [reposModCount]);

  // Client interfaces + config, for the row menu
  // Use the same URLs as the page where ContentRowButtonPlusMenu already works
  useEffect(() => {
    async function getClientData() {
      const interfacesResponse = await getJson(
        "/api/client-interfaces",
        debugRef.current,
      );
      if (interfacesResponse.ok) setClientInterfaces(interfacesResponse.json);

      const configResponse = await getJson(
        "/api/client-config",
        debugRef.current,
      );
      if (configResponse.ok) setClientConfig(configResponse.json);
    }
    getClientData();
  }, []);

  // Scroll area height = from the top of the list to the bottom of the window
  const headerRef = useRef(null);
  const scrollRef = useRef(null);
  const [listHeight, setListHeight] = useState(null);

  useLayoutEffect(() => {
    const update = () => {
      if (!scrollRef.current) return;
      const top = scrollRef.current.getBoundingClientRect().top;
      const bottomGap = 16; // space under the list; add a footer's height here if needed
      setListHeight(Math.max(window.innerHeight - top - bottomGap, 200));
    };

    update();
    window.addEventListener("resize", update);
    // header height can change (filters wrapping, data loading)
    const ro = new ResizeObserver(update);
    if (headerRef.current) ro.observe(headerRef.current);

    return () => {
      window.removeEventListener("resize", update);
      ro.disconnect();
    };
  }, [summaries]);

  // 3-dots menu for one row
  const rowMenu = (entry) => {
    const org = entry.local_path.split("/")[1];
    return (
      <ContentRowButtonPlusMenu
        repoInfo={{ ...entry, path: entry.local_path }}
        reposModCount={reposModCount}
        setReposModCount={setReposModCount}
        isNormal={!["_archived_", "_quarantine_"].includes(org)}
        clientInterfaces={clientInterfaces}
        clientConfig={clientConfig}
      />
    );
  };

  const addFab = (
    <Fab
      color="primary"
      variant="extended"
      size={isSmall ? "medium" : "large"}
      onClick={openAddMenu}
      aria-haspopup="menu"
      aria-expanded={addMenuOpen ? "true" : undefined}
      sx={{ flexShrink: 0 }}
    >
      <AddIcon sx={{ mr: 1 }} />
      <Typography>{t("pages:ensemble-workspace:add")}</Typography>
    </Fab>
  );

  const addMenu = (
    <PanMenuWrapper
      anchorEl={addMenuAnchor}
      isOpen={addMenuOpen}
      setIsOpen={setAddMenuOpen}
    >
      {/* <MenuItem onClick={runAddAction(handleNew)}>
        <ListItemIcon>
          <CreateNewFolderOutlinedIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t("pages:ensemble-workspace:new")}</ListItemText>
      </MenuItem>
      <MenuItem onClick={runAddAction(onImport)} disabled={!onImport}>
        <ListItemIcon>
          <FileUploadOutlinedIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t("pages:ensemble-workspace:import")}</ListItemText>
      </MenuItem>
      <MenuItem onClick={runAddAction(onDownload)} disabled={!onDownload}>
        <ListItemIcon>
          <FileDownloadOutlinedIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t("pages:ensemble-workspace:download")}</ListItemText>
      </MenuItem> */}
    </PanMenuWrapper>
  );

  const header = summaries && (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
      {!isSmall && addFab}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <SelectRessourcesHeader list={summaries} onFilter={setFiltered} />
      </Box>
    </Box>
  );

  return (
    <FullPageLayout>
      <Grid size={12}>
        <Box ref={headerRef}>{header}</Box>

        {/* Scrollable list */}
        <Box
          className="tile-scroll"
          ref={scrollRef}
          sx={{
            height: listHeight ?? "auto",
            overflowY: "auto",
          }}
        >
          {summaries && clientInterfaces && (
            <PanListTable
              list={filtered}
              IconButtonSecondary={
                clientInterfaces && filtered[0]
                  ? rowMenu(filtered[0])
                  : undefined
              }
            />
          )}

          {/* Sticky FAB lives inside the scroll container so it sticks */}
          {isSmall && (
            <Box
              sx={{
                position: "sticky",
                bottom: theme.spacing(2),
                display: "flex",
                justifyContent: "flex-end",
                pointerEvents: "none", // clicks pass through to the list, except on the FAB
                "& > *": { pointerEvents: "auto" },
              }}
            >
              {addFab}
            </Box>
          )}
        </Box>

        {addMenu}
      </Grid>
    </FullPageLayout>
  );
}
