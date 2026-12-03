import {IRxStandardProps} from '@helix/platform/view/api';
import {ContextSettings} from '../../shared/context-values';
export interface IYrellKanbanProperties extends IRxStandardProps, ContextSettings {
  name:string;assignmentGroupField?:string;areaJson?:string;areaKey?:string;sourceRecord?:string;arFormName?:string;keyField?:string;titleField?:string;columnField?:string;fieldMap?:string;columnValues?:string;cardLinkTemplate?:string;allowLaneMove?:string;boardJson?:string;boardKey:string;boardRecordDefinitionName:string;templateRecordDefinitionName:string;preferredLanguage:string;
  themePrimary?:string;themeBoard?:string;themeColumn?:string;themeCard?:string;themeCardEdge?:string;themeFilter?:string;themeFilterActive?:string;themeButton?:string;
  displayMode?:string;personalUserKey?:string;personalRecordDefinitionName?:string;currentAssigneeValue?:string;linkedBoardKey?:string;boardUrlTemplate?:string;selectedBoardKey?:string;selectedRecordId?:string;lastMoveStatus?:string;errorText?:string;api?:any;
}
