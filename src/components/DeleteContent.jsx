import { useContext } from "react";
import { DialogContent, DialogContentText, Typography } from "@mui/material";
import { postEmpty } from "pankosmia-lib/http";
import { doI18n } from "pankosmia-lib/i18n";
import { i18nContext, debugContext } from "pankosmia-rcl";
import { enqueueSnackbar } from "notistack";
import {
  PanDialog,
  PanDialogActions,
  PanBasicDialog,
  PanDialogActionsArray,
} from "pankosmia-rcl";
function DeleteContent({
  repoInfo,
  open,
  closeFn,
  reposModCount,
  setReposModCount,
}) {
  const { i18nRef } = useContext(i18nContext);
  const { debugRef } = useContext(debugContext);

  const deleteRepo = async (repo_path) => {
    const deleteUrl = `/api/git/delete/${repo_path}`;
    const deleteResponse = await postEmpty(deleteUrl, debugRef.current);
    if (deleteResponse.ok) {
      enqueueSnackbar(doI18n("pages:content:repo_deleted", i18nRef.current), {
        variant: "success",
      });
      setReposModCount(reposModCount + 1);
    } else {
      enqueueSnackbar(
        doI18n("pages:content:could_not_delete_repo", i18nRef.current),
        {
          variant: "error",
        },
      );
    }
  };

  return (
    <PanBasicDialog
      titleLabel={`${doI18n("pages:content:delete_title", i18nRef.current)}`}
      isOpen={open}
      closeFn={() => closeFn()}
      actionsButtonArray={PanDialogActionsArray({
        actionLabel: doI18n("pages:content:delete_content", i18nRef.current),
        closeFn: () => closeFn(),
        closeLabel: doI18n("pages:content:cancel", i18nRef.current),
        closeOnAction: false,
        actionFn: async () => {
          await deleteRepo(repoInfo.path);
          closeFn();
        },
      })}
    >
      <DialogContentText>
        {doI18n(
          "pages:content:about_to_delete_content",
          i18nRef.current,
        ).replace("{document_name}", repoInfo.name)}
      </DialogContentText>
    </PanBasicDialog>
  );
}

export default DeleteContent;
