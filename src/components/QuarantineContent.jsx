import { useContext } from "react";
import { DialogContent, DialogContentText } from "@mui/material";
import { doI18n } from "pankosmia-lib/i18n";
import { postEmpty } from "pankosmia-lib/http";
import { i18nContext, debugContext } from "pankosmia-rcl";
import { enqueueSnackbar } from "notistack";
import { PanBasicDialog, PanDialogActionsArray } from "pankosmia-rcl";

function QuarantineContent({
  repoInfo,
  open,
  closeFn,
  reposModCount,
  setReposModCount,
}) {
  const { i18nRef } = useContext(i18nContext);
  const { debugRef } = useContext(debugContext);

  const quarantineRepo = async (repo_path) => {
    const quarantineUrl = `/api/git/copy/${repo_path}?target_path=_local_/_quarantine_/${repo_path.split("/")[2]}&delete_src`;
    const quarantineResponse = await postEmpty(quarantineUrl, debugRef.current);
    if (quarantineResponse.ok) {
      enqueueSnackbar(
        doI18n("pages:content:repo_quarantined", i18nRef.current),
        {
          variant: "success",
        },
      );
      setReposModCount(reposModCount + 1);
    } else {
      enqueueSnackbar(
        doI18n("pages:content:could_not_quarantine_repo", i18nRef.current),
        {
          variant: "error",
        },
      );
    }
  };

  return (
    <PanBasicDialog
      titleLabel={`${doI18n("pages:content:quarantine_title", i18nRef.current)}`}
      isOpen={open}
      closeFn={() => closeFn()}
      actionsButtonArray={PanDialogActionsArray({
        actionLabel: doI18n(
          "pages:content:quarantine_content",
          i18nRef.current,
        ),
        closeFn: () => closeFn(),
        closeLabel: doI18n("pages:content:cancel", i18nRef.current),
        closeOnAction: false,
        actionFn: async () => {
          await quarantineRepo(repoInfo.path);
          closeFn();
        },
      })}
    >
      <DialogContentText>
        {doI18n(
          "pages:content:about_to_quarantine_content",
          i18nRef.current,
        ).replace("{document_name}", repoInfo.name)}
      </DialogContentText>
    </PanBasicDialog>
  );
}

export default QuarantineContent;
