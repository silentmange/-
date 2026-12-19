import {initBotId} from 'botid/client/core'
export function enable(){
  initBotId({protect:[{path:'/api/corporate-enquiry',method:'POST',advancedOptions:{checkLevel:'basic'}}]})
}
