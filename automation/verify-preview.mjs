import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {chromium} from 'playwright-core'

const browser=await chromium.launch(process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'})
const results=[]
try{
  for(const width of [360,1366])for(const theme of ['light','dark']){
    const measurements=[]
    for(const root of [process.argv[2],path.resolve('dist'),process.argv[2]]){
      const page=await browser.newPage({viewport:{width,height:700},reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      await page.route('**/*',route=>{
        const url=new URL(route.request().url())
        const file=path.resolve(root,'.'+decodeURIComponent(url.pathname))
        if(url.host!=='preview.invalid'||!file.startsWith(root+path.sep))return route.abort()
        return route.fulfill({path:file}).catch(()=>route.abort())
      })
      const url='http://preview.invalid/iframe.html?viewMode=story&globals=theme:'+theme+'&id='
      const sizes=[]
      for(const story of ['components-button--solid','patterns-project-name--preview']){
        await page.goto(url+story,{waitUntil:'domcontentloaded'})
        await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme)
        const button=page.locator('#storybook-root .ds-button').first()
        await button.waitFor()
        sizes.push(await button.evaluate(n=>parseFloat(getComputedStyle(n).paddingLeft)))
        if(story.startsWith('patterns')){
          const field=page.getByRole('textbox')
          await button.click()
          await page.getByText('Enter a project name.').waitFor()
          assert(await field.evaluate(n=>n===document.activeElement))
          await field.fill('Project Atlas')
          await field.press('Enter')
          await page.getByText('Preview ready').waitFor()
          assert.equal(await page.locator('form strong').textContent(),'Project Atlas')
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
          await page.screenshot({path:path.resolve('..',theme+'-'+width+'-'+measurements.length+'.png')})
        }
      }
      assert.deepEqual(errors,[])
      measurements.push(sizes)
      await page.close()
    }
    const [before,after,restored]=measurements
    assert.deepEqual(after,before.map(n=>n+4))
    assert.deepEqual(restored,before)
    results.push({width,theme,before,after,restored})
    console.log('PASS',width,theme,before,after,restored)
  }
  fs.writeFileSync('../measurements.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
