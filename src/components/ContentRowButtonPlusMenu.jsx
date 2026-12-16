import {
  IconButton,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  ListItemText,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import ArrowRightIcon from "@mui/icons-material/ArrowRight";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import ExportIcon from "./v1/fileIcon/ExportIcon";
import BookIcon from "./v1/fileIcon/BookIcon";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import { getJson, postJson } from "pankosmia-lib/http";
import { doI18n } from "pankosmia-lib/i18n";
import { i18nContext, debugContext, productContext } from "pankosmia-rcl";
import CopyContent from "./CopyContent";
import ArchiveContent from "./ArchiveContent";
import QuarantineContent from "./QuarantineContent";
import RestoreContent from "./RestoreContent";
import DeleteContent from "./DeleteContent";
import { useState, useContext, useEffect, useRef } from "react";
import { enqueueSnackbar } from "notistack";
import VersionManagerIcon from "./v1/fileIcon/VersionManagerIcon";

const getEditFlavors = (data) => {
  let map = {};
  if (data) {
    for (let v of Object.values(data)) {
      if (!v.endpoints) continue;
      for (let [k, t] of Object.entries(v.endpoints)) {
        if (t.edit?.length > 0) {
          if (!map[k]) {
            map[k] = 1;
          }
        }
      }
    }
  }
  return Object.keys(map);
};

// Items the clients declare for one endpoint field (new_book, import_book…)
const getEndpointItems = (clientInterfaces, field, repoPath, i18n) =>
  Object.entries(clientInterfaces ?? {}).flatMap(([category, categoryValue]) =>
    Object.entries(categoryValue?.endpoints ?? {}).flatMap(
      ([key, endpointValue]) => {
        const docs = endpointValue?.[field];
        if (!Array.isArray(docs)) return [];
        return docs.map((doc) => ({
          id: `${field}-${doc.label}`,
          category: key,
          label: doI18n(doc.label, i18n),
          url:
            "/clients/" +
            category +
            "#" +
            doc.url.replace("%%REPO_PATH%%", repoPath),
        }));
      },
    ),
  );

function ContentRowButtonPlusMenu({
  repoInfo,
  reposModCount,
  setReposModCount,
  isNormal,
  clientInterfaces,
  clientConfig,
}) {
  const { i18nRef } = useContext(i18nContext);
  const { debugRef } = useContext(debugContext);
  const { productRef } = useContext(productContext);
  const t = (key) => doI18n(key, i18nRef.current);

  const [contentRowAnchorEl, setContentRowAnchorEl] = useState(null);
  const contentRowOpen = Boolean(contentRowAnchorEl);

  // Dialogs
  const [copyContentAnchorEl, setCopyContentAnchorEl] = useState(null);
  const [archiveContentAnchorEl, setArchiveContentAnchorEl] = useState(null);
  const [quarantineContentAnchorEl, setQuarantineContentAnchorEl] =
    useState(null);
  const [restoreContentAnchorEl, setRestoreContentAnchorEl] = useState(null);
  const [deleteContentAnchorEl, setDeleteContentAnchorEl] = useState(null);

  // Submenu: { name: "export" | "book" | "move", anchorEl }
  const [subMenu, setSubMenu] = useState(null);
  const subMenuCloseTimeoutRef = useRef(null);

  const openSubMenu = (name) => (event) => {
    clearTimeout(subMenuCloseTimeoutRef.current);
    setSubMenu({ name, anchorEl: event.currentTarget });
  };
  const scheduleCloseSubMenu = () => {
    subMenuCloseTimeoutRef.current = setTimeout(() => setSubMenu(null), 200);
  };
  const cancelCloseSubMenu = () => {
    clearTimeout(subMenuCloseTimeoutRef.current);
  };
  const closeSubMenuNow = () => {
    clearTimeout(subMenuCloseTimeoutRef.current);
    setSubMenu(null);
  };
  const closeAll = () => {
    closeSubMenuNow();
    setContentRowAnchorEl(null);
  };

  useEffect(() => () => clearTimeout(subMenuCloseTimeoutRef.current), []);

  const [status, setStatus] = useState([]);
  const [localRepos, setLocalRepos] = useState([]);

  const isArchiveMenuEnabled =
    clientConfig?.["core-client-content"]
      ?.find((section) => section.id === "config")
      ?.fields?.find((field) => field.id === "archiveMenu")?.value !== false;

  const path = repoInfo.path;
  const flavor = repoInfo.flavor;
  const [root, org, repoName] = path.split("/");
  const isLocalProject = path.includes("_local_/_local_");
  const editFlavors = getEditFlavors(clientInterfaces);

  const goTo = (url) => () => {
    closeAll();
    window.location.href = url;
  };
  const openDialog = (setAnchor) => (event) => {
    setAnchor(event.currentTarget);
    closeAll();
  };

  /* ---------------- Items ---------------- */

  // Exports (pdf / usfm / zip…) for this flavor
  const exportItems = Object.entries(clientInterfaces ?? {})
    .flatMap(([category, categoryValue]) =>
      Object.entries(categoryValue?.endpoints ?? {}).flatMap(
        ([endpointKey, endpointValue]) => {
          const exportsArray = endpointValue?.export;
          if (!Array.isArray(exportsArray)) return [];
          return exportsArray.flatMap((doc) => {
            const flavorItems = doc?.subMenu?.[0];
            if (!flavorItems) return [];
            return Object.entries(flavorItems).flatMap(([key, items]) =>
              items
                .filter(
                  (item) =>
                    key !== "pdf" ||
                    (productRef.current && productRef.current.os !== "android"),
                )
                .map((item) => ({
                  endpoint: endpointKey,
                  key, // pdf / usfm / zip…
                  label: doI18n(item.label, i18nRef.current),
                  url:
                    "/clients/" +
                    category +
                    "#" +
                    item.url.replace("%%REPO_PATH%%", path),
                })),
            );
          });
        },
      ),
    )
    .filter((item) => item.endpoint === flavor || item.endpoint === "all");

  const pdfExports = exportItems.filter((item) => item.key === "pdf");
  const otherExports = exportItems.filter((item) => item.key !== "pdf");

  // Version manager (local projects only)
  const versionManagers = isLocalProject
    ? Object.entries(clientInterfaces ?? {}).flatMap(
        ([category, categoryValue]) =>
          Object.values(categoryValue?.endpoints ?? {}).flatMap(
            (endpointValue) => {
              const managerArray = endpointValue?.manager;
              if (!Array.isArray(managerArray)) return [];
              return managerArray.map((item) => ({
                url: "/clients/" + category + "#" + item.url,
              }));
            },
          ),
      )
    : [];

  // Book manager: new / delete / import book (local projects only)
  const bookItems = isLocalProject
    ? ["new_book", "delete_book", "import_book"].flatMap((field) =>
        getEndpointItems(clientInterfaces, field, path, i18nRef.current).filter(
          (item) => item.category === flavor,
        ),
      )
    : [];

  // Move to…: local copy, archive, quarantine
  const moveItems = [];
  if (isArchiveMenuEnabled) {
    moveItems.push(
      {
        id: "archive",
        label: t("pages:content:archive_content"),
        onClick: openDialog(setArchiveContentAnchorEl),
        disabled: org === "_archived_",
      },
      {
        id: "quarantine",
        label: t("pages:content:quarantine_content"),
        onClick: openDialog(setQuarantineContentAnchorEl),
        disabled: org === "_quarantine_",
      },
    );
  }

  // What the open submenu shows
  const subMenuItems =
    {
      export: otherExports.map((item) => ({
        id: `${item.key}-${item.label}`,
        label: item.label,
        onClick: goTo(item.url),
      })),
      book: bookItems.map((item) => ({
        id: item.id,
        label: item.label,
        onClick: goTo(item.url),
      })),
      move: moveItems,
    }[subMenu?.name] ?? [];

  /* ---------------- API calls ---------------- */

  const repoStatus = async (repo_path) => {
    const statusResponse = await getJson(
      `/api/git/status/${repo_path}`,
      debugRef.current,
    );
    if (statusResponse.ok) {
      setStatus(statusResponse.json);
    } else {
      enqueueSnackbar(t("pages:content:could_not_fetch_commits"), {
        variant: "error",
      });
    }
  };

  const reloadIngredient = async () => {
    const reloadResponse = await postJson(
      `/api/burrito/metadata/remake-ingredients/${path}`,
      debugRef.current,
    );
    if (reloadResponse.ok) {
      enqueueSnackbar(t("pages:content:remake_metadata") + " " + path, {
        variant: "success",
      });
    } else {
      enqueueSnackbar(t("pages:content:could_not_reload") + " " + path, {
        variant: "error",
      });
    }
  };

  const listLocalRepos = async () => {
    const reposResponse = await getJson(
      `/api/git/list-local-repos`,
      debugRef.current,
    );
    if (reposResponse.ok) {
      setLocalRepos(reposResponse.json);
    } else {
      enqueueSnackbar(
        `${t("pages:content:could_not_fetch_repos")}: ${JSON.parse(reposResponse?.error).reason}`,
        { variant: "error" },
      );
    }
  };

  useEffect(() => {
    const updateRepoData = async () => {
      await repoStatus(path);
      await listLocalRepos();
    };
    if (contentRowOpen) {
      updateRepoData().then();
    }
  }, [contentRowOpen]);

  /* ---------------- Rendering ---------------- */

  // Plain item of the main menu (hovering it closes any open submenu)
  const renderItem = ({ id, icon, label, onClick, disabled }) => (
    <MenuItem
      key={id}
      onClick={onClick}
      onMouseEnter={closeSubMenuNow}
      disabled={disabled}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  // Item that opens a submenu (hover or click)
  const renderSubMenuTrigger = (name, icon, label) => (
    <MenuItem
      key={`sub-${name}`}
      onClick={openSubMenu(name)}
      onMouseEnter={openSubMenu(name)}
      onMouseLeave={scheduleCloseSubMenu}
      selected={subMenu?.name === name}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText>{label}</ListItemText>
      <ArrowRightIcon
        fontSize="small"
        sx={{ color: "text.secondary", ml: 2 }}
      />
    </MenuItem>
  );

  // Menu children as an array (MUI Menu does not accept Fragments)
  const mainItems = [];

  if (isNormal) {
    const firstGroup = [
      ...(editFlavors.includes(flavor)
        ? [
            renderItem({
              id: "copy",
              icon: "",
              label: t("pages:content:copy_content"),
              onClick: openDialog(setCopyContentAnchorEl),
              disabled:
                org === "_local_" ||
                localRepos.includes("_local_/_local_/" + repoName),
            }),
          ]
        : []),
      ...pdfExports.map((item) =>
        renderItem({
          id: `pdf-${item.label}`,
          icon: <PrintOutlinedIcon fontSize="small" />,
          label:
            pdfExports.length === 1
              ? t("pages:content:print_as_pdf")
              : item.label,
          onClick: goTo(item.url),
        }),
      ),
      ...(otherExports.length > 0
        ? [
            renderSubMenuTrigger(
              "export",
              <ExportIcon fontSize="small" />,
              t("pages:content:export_as"),
            ),
          ]
        : []),
      ...versionManagers.map((vm, index) =>
        renderItem({
          id: `vm-${index}`,
          icon: <VersionManagerIcon fontSize="small" />,
          label: t("pages:content:version_manager"),
          onClick: goTo(`${vm.url}?repoPath=${path}`),
          disabled: root !== "_local_" || org === "_updates_",
        }),
      ),
    ];

    const bookIcon = <BookIcon fontSize="small" />;
    const secondGroup = [
      // one book action → direct link, several → submenu
      ...(bookItems.length === 1
        ? [
            renderItem({
              id: "book",
              icon: bookIcon,
              label: t("pages:content:book_manager"),
              onClick: goTo(bookItems[0].url),
            }),
          ]
        : []),
      ...(bookItems.length > 1
        ? [
            renderSubMenuTrigger(
              "book",
              bookIcon,
              t("pages:content:book_manager"),
            ),
          ]
        : []),
      ...(moveItems.length > 0
        ? [
            renderSubMenuTrigger(
              "move",
              <DriveFileMoveOutlinedIcon fontSize="small" />,
              t("pages:content:move_to"),
            ),
          ]
        : []),
      renderItem({
        id: "delete",
        icon: <DeleteOutlinedIcon fontSize="small" />,
        label: t("pages:content:delete_content"),
        onClick: openDialog(setDeleteContentAnchorEl),
      }),
      ...(isLocalProject && debugRef.current
        ? [
            renderItem({
              id: "remake",
              icon: <RefreshOutlinedIcon fontSize="small" />,
              label: t("pages:content:remake_metadata"),
              onClick: () => {
                reloadIngredient();
                closeAll();
              },
            }),
          ]
        : []),
    ];

    mainItems.push(...firstGroup);
    if (firstGroup.length > 0) mainItems.push(<Divider key="divider" />);
    mainItems.push(...secondGroup);
  } else {
    if (!path.includes("_updates_")) {
      mainItems.push(
        renderItem({
          id: "restore",
          icon: <RestoreOutlinedIcon fontSize="small" />,
          label: t("pages:content:restore_content"),
          onClick: openDialog(setRestoreContentAnchorEl),
          disabled: ["_local_", "BurritoTruck", "uW"].every(
            (str) => org === str,
          ),
        }),
      );
    }
    mainItems.push(
      renderItem({
        id: "delete",
        icon: <DeleteOutlinedIcon fontSize="small" />,
        label: t("pages:content:delete_from_device"),
        onClick: openDialog(setDeleteContentAnchorEl),
      }),
    );
  }

  return (
    <>
      <IconButton
        onClick={(event) => {
          setContentRowAnchorEl(event.currentTarget);
        }}
      >
        <MoreVertIcon />
      </IconButton>

      {/* Main menu */}
      <Menu
        anchorEl={contentRowAnchorEl}
        open={contentRowOpen}
        onClose={closeAll}
        slotProps={{ paper: { sx: { minWidth: 220 } } }}
      >
        {mainItems}
      </Menu>

      {/* Submenu: Export as… / Book manager / Move to… */}
      <Menu
        anchorEl={subMenu?.anchorEl}
        open={Boolean(subMenu)}
        onClose={closeAll}
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        autoFocus={false}
        disableAutoFocusItem
        sx={{ pointerEvents: "none" }}
        slotProps={{
          paper: {
            onMouseEnter: cancelCloseSubMenu,
            onMouseLeave: scheduleCloseSubMenu,
            sx: { pointerEvents: "auto", minWidth: 180 },
          },
        }}
      >
        {subMenuItems.map((item) => (
          <MenuItem
            key={item.id}
            onClick={item.onClick}
            disabled={item.disabled}
          >
            <ListItemText>{item.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>

      <CopyContent
        repoInfo={repoInfo}
        open={Boolean(copyContentAnchorEl)}
        closeFn={() => setCopyContentAnchorEl(null)}
        reposModCount={reposModCount}
        setReposModCount={setReposModCount}
      />
      <ArchiveContent
        repoInfo={repoInfo}
        open={Boolean(archiveContentAnchorEl)}
        closeFn={() => setArchiveContentAnchorEl(null)}
        reposModCount={reposModCount}
        setReposModCount={setReposModCount}
      />
      <QuarantineContent
        repoInfo={repoInfo}
        open={Boolean(quarantineContentAnchorEl)}
        closeFn={() => setQuarantineContentAnchorEl(null)}
        reposModCount={reposModCount}
        setReposModCount={setReposModCount}
      />
      <RestoreContent
        repoInfo={repoInfo}
        open={Boolean(restoreContentAnchorEl)}
        closeFn={() => setRestoreContentAnchorEl(null)}
        reposModCount={reposModCount}
        setReposModCount={setReposModCount}
      />
      <DeleteContent
        repoInfo={repoInfo}
        open={Boolean(deleteContentAnchorEl)}
        closeFn={() => setDeleteContentAnchorEl(null)}
        reposModCount={reposModCount}
        setReposModCount={setReposModCount}
      />
    </>
  );
}

export default ContentRowButtonPlusMenu;
