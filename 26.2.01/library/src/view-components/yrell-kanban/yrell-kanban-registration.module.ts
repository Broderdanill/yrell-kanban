import {NgModule} from '@angular/core';
import {RX_STANDARD_PROPS_DESC,RxViewComponentRegistryService,ViewComponentPropertyType} from '@helix/platform/view/api';
import {YrellKanbanComponent} from './runtime/yrell-kanban.component';
import {YrellKanbanDesignComponent} from './design/yrell-kanban-design.component';
import {YrellKanbanDesignModel} from './design/yrell-kanban-design.model';
@NgModule()
export class YrellKanbanRegistrationModule {
 constructor(registry:RxViewComponentRegistryService){
  registry.register({type:'com-yrell-kanban-board',name:'Yrell Kanban Board',group:'Yrell Kanban',icon:'wall',
   component:YrellKanbanComponent,designComponent:YrellKanbanDesignComponent,designComponentModel:YrellKanbanDesignModel,
   properties:[...(['name','assignmentGroupField','areaJson','areaKey','sourceRecord','arFormName','keyField','titleField','columnField','fieldMap','columnValues','cardLinkTemplate','allowLaneMove','boardJson','boardKey','boardRecordDefinitionName','templateRecordDefinitionName','preferredLanguage','themePrimary','themeBoard','themeColumn','themeCard','themeCardEdge','themeFilter','themeFilterActive','displayMode','selectedBoardKey','personalRecordDefinitionName','selectedRecordId','lastMoveStatus','errorText'] as const).map(name=>({name,type:ViewComponentPropertyType.String,enableExpressionEvaluation:false})),
    ...Array.from({length:8},(_,i)=>i+1).flatMap(i=>[{name:'contextName'+i,type:ViewComponentPropertyType.String,enableExpressionEvaluation:false},{name:'contextValue'+i,type:ViewComponentPropertyType.String,enableExpressionEvaluation:true}]),
    {name:'themeButton',type:ViewComponentPropertyType.String,enableExpressionEvaluation:false},
    {name:'personalUserKey',type:ViewComponentPropertyType.String,enableExpressionEvaluation:true},
    {name:'currentAssigneeValue',type:ViewComponentPropertyType.String,enableExpressionEvaluation:true},
    {name:'linkedBoardKey',type:ViewComponentPropertyType.String,enableExpressionEvaluation:true},
    {name:'boardUrlTemplate',type:ViewComponentPropertyType.String,enableExpressionEvaluation:false},
    {name:'api',type:ViewComponentPropertyType.Object},...RX_STANDARD_PROPS_DESC]
  });
 }
}
