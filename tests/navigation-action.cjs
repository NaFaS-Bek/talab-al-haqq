'use strict';
// A user-visible navigation action works on both the prior release and desktop drawer.
async function clickNav(page, id) {
  const toggle=page.locator('#drawerToggle');
  if(await toggle.isVisible()){
    if(await toggle.getAttribute('aria-expanded')!=='true') await toggle.click();
    const item=page.locator('#sectionDrawer [data-drawer-tab="'+id+'"]');
    await item.click();
    // The drawer remains open after selection, as required. Close explicitly
    // before unrelated reading/search checks.
    if(await toggle.getAttribute('aria-expanded')==='true') await page.locator('#drawerClose').click();
    return;
  }
  await page.locator('#nav [data-tab="'+id+'"]').click();
}
module.exports={clickNav};
