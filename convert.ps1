# Convert Thymeleaf templates to static HTML
# Run this with: powershell -File convert.ps1

$publicDir = "public"
$fragmentsDir = "src\main\resources\templates\fragments"

# Read fragments
$headContent = Get-Content "$fragmentsDir\head.html" -Raw
$headContent = $headContent -replace '<!DOCTYPE html>', ''
$headContent = $headContent -replace '<html xmlns:th="http://www.thymeleaf.org">', ''
$headContent = $headContent -replace '</html>', ''
$headContent = $headContent -replace '<head>', ''
$headContent = $headContent -replace '</head>', ''

$customerNav = Get-Content "$fragmentsDir\customer-nav.html" -Raw
$customerNav = $customerNav -replace '<!DOCTYPE html>', ''
$customerNav = $customerNav -replace '<html xmlns:th="http://www.thymeleaf.org">', ''
$customerNav = $customerNav -replace '</html>', ''
$customerNav = $customerNav -replace '<body>', ''
$customerNav = $customerNav -replace '</body>', ''

$adminNav = Get-Content "$fragmentsDir\admin-nav.html" -Raw
$adminNav = $adminNav -replace '<!DOCTYPE html>', ''
$adminNav = $adminNav -replace '<html xmlns:th="http://www.thymeleaf.org">', ''
$adminNav = $adminNav -replace '</html>', ''
$adminNav = $adminNav -replace '<body>', ''
$adminNav = $adminNav -replace '</body>', ''

$adminSidebar = Get-Content "$fragmentsDir\admin-sidebar.html" -Raw
$adminSidebar = $adminSidebar -replace '<!DOCTYPE html>', ''
$adminSidebar = $adminSidebar -replace '<html xmlns:th="http://www.thymeleaf.org">', ''
$adminSidebar = $adminSidebar -replace '</html>', ''
$adminSidebar = $adminSidebar -replace '<body>', ''
$adminSidebar = $adminSidebar -replace '</body>', ''

# Process all HTML files
Get-ChildItem -Path $publicDir -Recurse -Filter "*.html" | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    
    # Remove Thymeleaf namespace
    $content = $content -replace 'xmlns:th="http://www.thymeleaf.org"', ''
    
    # Replace head fragment
    $content = $content -replace '<head th:replace="~\{fragments/head :: head\}"></head>', $headContent
    
    # Replace customer nav
    $content = $content -replace '<div th:replace="~\{fragments/customer-nav :: body\}"></div>', $customerNav
    
    # Replace admin nav
    $content = $content -replace '<div th:replace="~\{fragments/admin-nav :: body\}"></div>', $adminNav
    
    # Replace admin sidebar
    $content = $content -replace '<div th:replace="~\{fragments/admin-sidebar :: body\}"></div>', $adminSidebar
    
    # Remove remaining th: attributes
    $content = $content -replace 'th:(text|each|if|unless|switch|case|with|class|href|src|action|method|value|selected|checked|field|errors|style|alt|title|data|onclick|id|name|placeholder|disabled|readonly|required|inline)="[^"]*"', ''
    $content = $content -replace 'th:remove="[^"]*"', ''
    $content = $content -replace 'th:fragment="[^"]*"', ''
    $content = $content -replace 'th:attr="[^"]*"', ''
    $content = $content -replace 'th:block', 'div'
    $content = $content -replace '</th:block>', '</div>'
    
    # Clean up empty lines
    $content = $content -replace '^\s*$\n', ''
    
    Set-Content $_.FullName -Value $content -NoNewline
    Write-Host "Converted: $($_.FullName)"
}

Write-Host "`nAll templates converted to static HTML"
