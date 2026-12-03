import {initialStorage} from '../../../shared/default-storage';
import {Injector} from '@angular/core';
import {IViewDesignerComponentModel,RX_STANDARD_PROPS_DEFAULT_VALUES} from '@helix/platform/view/api';
import {IViewComponentDesignSandbox,ViewDesignerComponentModel} from '@helix/platform/view/designer';
import {TextFormControlComponent,ExpressionFormControlComponent} from '@helix/platform/shared/components';
import {RxDefinitionPickerComponent,RxDefinitionPickerType} from './sdk-metadata';
import {readNativeArea} from '../../../shared/native-mapping';
import {takeUntil} from 'rxjs/operators';
import {IYrellKanbanProperties} from '../yrell-kanban.types';
const defaults:IYrellKanbanProperties={...RX_STANDARD_PROPS_DEFAULT_VALUES,...Object.fromEntries(Array.from({length:8},(_,i)=>i+1).flatMap(i=>[['contextName'+i,''],['contextValue'+i,'']])),name:'Yrell Kanban Board',assignmentGroupField:'',displayMode:'selector',linkedBoardKey:'',boardUrlTemplate:'',selectedBoardKey:'',boardJson:'',boardKey:'',areaJson:'',areaKey:'',sourceRecord:'',arFormName:'',keyField:'',titleField:'',columnField:'',fieldMap:'',columnValues:'',cardLinkTemplate:'',allowLaneMove:'false',
 boardRecordDefinitionName:'',templateRecordDefinitionName:'',preferredLanguage:'sv',themePrimary:'',themeBoard:'',themeColumn:'',themeCard:'',themeCardEdge:'',themeFilter:'',themeFilterActive:'',themeButton:'',selectedRecordId:'',lastMoveStatus:'idle',errorText:''};
export class YrellKanbanDesignModel extends ViewDesignerComponentModel implements IViewDesignerComponentModel<IYrellKanbanProperties> {
 constructor(protected injector:Injector,protected sandbox:IViewComponentDesignSandbox){super(injector,sandbox);
  const picker=(name:string,label:string)=>({name,component:RxDefinitionPickerComponent,options:{label,definitionType:RxDefinitionPickerType.RegularRecord}});
  const text=(name:string,label:string)=>({name,component:TextFormControlComponent,options:{label}});
  sandbox.updateInspectorConfig({inspectorSectionConfigs:[
   {label:'Data source',controls:[picker('sourceRecord','Innovation Studio record definition')]},
   {label:'Board area',controls:[text('name','Component name'),text('boardKey','Initial / single board key (literal)'),{name:'linkedBoardKey',component:ExpressionFormControlComponent,options:{label:'Board key from view input (optional)',dataDictionary$:this.expressionConfigurator.getDataDictionary(),operators:this.expressionConfigurator.getOperators(),isRequired:false}},text('boardUrlTemplate','Board URL template (optional; {boardKey})')]},
   {label:'Personal experience (optional)',controls:[picker('personalRecordDefinitionName','Personal preferences record (server storage)'),...['personalUserKey','currentAssigneeValue'].map((name)=>({name,component:ExpressionFormControlComponent,options:{label:name==='personalUserKey'?'Current user identity (legacy local storage / optional scope binding)':'Current user value for assignee filter',dataDictionary$:this.expressionConfigurator.getDataDictionary(),operators:this.expressionConfigurator.getOperators(),isRequired:false}}))]},
   {label:'Context variables (optional)',controls:Array.from({length:8},(_,i)=>i+1).flatMap(i=>[text('contextName'+i,'Context '+i+' name (default Context'+i+')'),{name:'contextValue'+i,component:ExpressionFormControlComponent,options:{label:'Context '+i+' value expression',dataDictionary$:this.expressionConfigurator.getDataDictionary(),operators:this.expressionConfigurator.getOperators(),isRequired:false}}])},
   {label:'Storage / advanced',controls:[text('areaKey','Area key (unique in board store)'),picker('boardRecordDefinitionName','Custom board storage record'),text('areaJson','Area JSON (native / advanced)'),text('boardJson','Standalone board JSON (legacy)'),text('templateRecordDefinitionName','Legacy template record (optional)')]}]});
  sandbox.getComponentPropertyValue('name').pipe(takeUntil(sandbox.destroyed$)).subscribe((name:any)=>
    sandbox.setCommonDataDictionary({label:String(name||'Yrell Kanban'),children:['selectedBoardKey','selectedRecordId','lastMoveStatus','errorText','api']
      .map(k=>({label:k,expression:this.getExpressionForProperty(k)}))}));
 }
 get designSandbox():IViewComponentDesignSandbox{return this.sandbox;}
 static getInitialProperties(input?:IYrellKanbanProperties):IYrellKanbanProperties{
  const result={...defaults,...initialStorage(input),...input};try{const a=readNativeArea(result.areaJson);if(a?.defaultBoard.dataset.adapter==='HELIX_RECORD'){if(a.defaultBoard.dataset.recordIdField===1){result.arFormName=result.arFormName||a.defaultBoard.dataset.recordDefinition;}else result.sourceRecord=result.sourceRecord||a.defaultBoard.dataset.recordDefinition;result.areaKey=result.areaKey||a.areaKey;}}catch{/* Preserve malformed advanced configuration for explicit repair. */}return result;
 }
}
