// API Base URL
const API_URL = 'https://seo-web-app-teal.vercel.app/api';

// DOM Elements
const form = document.getElementById('analyzeForm');
const urlInput = document.getElementById('urlInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const loadingSection = document.getElementById('loading');
const resultsSection = document.getElementById('results');

// State
let analysisResults = null;

// Event Listeners
form.addEventListener('submit', handleAnalyze);
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', handleTabClick);
});

// Handle Form Submit
async function handleAnalyze(e) {
    e.preventDefault();
    
    let url = urlInput.value.trim();
    
    // Add protocol if missing
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }
    
    // Update UI
    showLoading(true);
    hideResults();
    
    try {
        const response = await fetch(`${API_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url })
        });
        
        if (!response.ok) {
            throw new Error('Analysis failed');
        }
        
        analysisResults = await response.json();
        displayResults(analysisResults);
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to analyze the website. Please check the URL and try again.');
    } finally {
        showLoading(false);
    }
}

// Show/Hide Loading
function showLoading(show) {
    loadingSection.style.display = show ? 'block' : 'none';
    analyzeBtn.querySelector('.btn-text').style.display = show ? 'none' : 'inline';
    analyzeBtn.querySelector('.btn-loader').style.display = show ? 'inline' : 'none';
    analyzeBtn.disabled = show;
}

// Hide Results
function hideResults() {
    resultsSection.style.display = 'none';
}

// Display Results
function displayResults(data) {
    resultsSection.style.display = 'block';
    
    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth' });
    
    // Update score
    updateScore(data.score);
    
    // Update URL and meta
    document.getElementById('analyzedUrl').textContent = data.url;
    document.getElementById('fetchTime').textContent = data.fetchTime;
    document.getElementById('pageSize').textContent = data.performance.htmlSizeKB;
    
    // Update quick stats
    updateQuickStats(data);
    
    // Update all tabs
    displayMetaTags(data.meta);
    displayHeadings(data.headings);
    displaySocialTags(data.openGraph, data.twitterCards);
    displaySchema(data.schema);
    displayLinks(data.links);
    displayImages(data.images);
    displayPerformance(data);
    displaySecurity(data.security);
    displayRecommendations(data.recommendations);
}

// Update Score Circle
function updateScore(score) {
    const scoreCircle = document.getElementById('scoreCircle');
    const scoreValue = document.getElementById('scoreValue');
    
    // Calculate stroke offset
    const circumference = 2 * Math.PI * 45;
    const offset = circumference - (score / 100) * circumference;
    
    // Set color based on score
    let color = '#22c55e'; // green
    if (score < 50) {
        color = '#ef4444'; // red
    } else if (score < 75) {
        color = '#f59e0b'; // yellow
    }
    
    scoreCircle.style.stroke = color;
    scoreCircle.style.strokeDashoffset = offset;
    
    // Animate number
    animateNumber(scoreValue, 0, score, 1000);
}

// Animate Number
function animateNumber(element, start, end, duration) {
    const range = end - start;
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const value = Math.floor(start + range * easeOutQuad(progress));
        element.textContent = value;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    
    requestAnimationFrame(update);
}

function easeOutQuad(t) {
    return t * (2 - t);
}

// Update Quick Stats
function updateQuickStats(data) {
    let errors = 0;
    let warnings = 0;
    let passed = 0;
    let info = 0;
    
    // Count issues from all sections
    const allIssues = [
        ...data.headings.issues,
        ...data.canonical.issues,
        ...data.openGraph.issues,
        ...data.twitterCards.issues,
        ...data.schema.issues,
        ...data.hreflang.issues,
        ...data.images.issues,
        ...data.links.issues,
        ...data.inlineStyles.issues,
        ...data.javascript.issues,
        ...data.security.issues,
        ...data.mobile.issues,
        ...data.content.issues,
        ...data.performance.issues
    ];
    
    allIssues.forEach(issue => {
        if (issue.type === 'error') errors++;
        else if (issue.type === 'warning') warnings++;
        else if (issue.type === 'info') info++;
    });
    
    // Count passed checks
    if (data.meta.title.status === 'good') passed++;
    if (data.meta.description.status === 'good') passed++;
    if (data.meta.viewport.status === 'good') passed++;
    if (data.canonical.status === 'good') passed++;
    if (data.openGraph.status === 'good') passed++;
    if (data.twitterCards.status === 'good') passed++;
    if (data.schema.status === 'good') passed++;
    if (data.security.https) passed++;
    if (data.mobile.hasViewport) passed++;
    
    document.querySelector('#statErrors .stat-value').textContent = errors;
    document.querySelector('#statWarnings .stat-value').textContent = warnings;
    document.querySelector('#statPassed .stat-value').textContent = passed;
    document.querySelector('#statInfo .stat-value').textContent = info;
}

// Display Meta Tags
function displayMetaTags(meta) {
    const container = document.getElementById('metaResults');
    
    container.innerHTML = `
        ${createAnalysisItem('Title', meta.title.value, meta.title.status, `${meta.title.length} characters`)}
        ${createAnalysisItem('Description', meta.description.value, meta.description.status, `${meta.description.length} characters`)}
        ${createAnalysisItem('Keywords', meta.keywords.value || 'Not set', meta.keywords.value ? 'info' : 'info')}
        ${createAnalysisItem('Robots', meta.robots.value || 'Not set (defaults to index, follow)', 'info')}
        ${createAnalysisItem('Viewport', meta.viewport.value, meta.viewport.status)}
        ${createAnalysisItem('Charset', meta.charset.value, meta.charset.status)}
        ${createAnalysisItem('Language', meta.language.value || 'Not set', meta.language.status)}
        ${createAnalysisItem('Author', meta.author.value || 'Not set', 'info')}
    `;
}

// Display Headings
function displayHeadings(headings) {
    const container = document.getElementById('headingsResults');
    
    let html = '<div class="heading-tree">';
    
    headings.structure.forEach(heading => {
        const indent = (heading.level - 1) * 20;
        html += `
            <div class="heading-item" style="margin-left: ${indent}px">
                <span class="level">H${heading.level}</span>
                <span class="text">${escapeHtml(heading.text)}</span>
            </div>
        `;
    });
    
    html += '</div>';
    
    // Add issues
    if (headings.issues.length > 0) {
        html += '<div class="issues-list">';
        headings.issues.forEach(issue => {
            html += createIssueItem(issue);
        });
        html += '</div>';
    }
    
    // Summary
    html = `
        <div class="links-summary">
            <div class="link-stat">
                <div class="number">${headings.h1.length}</div>
                <div class="label">H1 Tags</div>
            </div>
            <div class="link-stat">
                <div class="number">${headings.h2.length}</div>
                <div class="label">H2 Tags</div>
            </div>
            <div class="link-stat">
                <div class="number">${headings.structure.length}</div>
                <div class="label">Total Headings</div>
            </div>
        </div>
    ` + html;
    
    container.innerHTML = html;
}

// Display Social Tags
function displaySocialTags(og, twitter) {
    const ogContainer = document.getElementById('ogResults');
    const twitterContainer = document.getElementById('twitterResults');
    
    // Open Graph
    let ogHtml = `<span class="status-badge ${og.status}">Score: ${og.score}%</span>`;
    
    if (og.image) {
        ogHtml += `
            <div class="social-preview">
                <img src="${og.image}" alt="OG Image" onerror="this.style.display='none'">
                <h5>${og.title || 'No title set'}</h5>
                <p>${og.description || 'No description set'}</p>
            </div>
        `;
    }
    
    ogHtml += `
        ${createAnalysisItem('og:title', og.title, og.title ? 'good' : 'warning')}
        ${createAnalysisItem('og:description', og.description, og.description ? 'good' : 'warning')}
        ${createAnalysisItem('og:image', og.image, og.image ? 'good' : 'warning')}
        ${createAnalysisItem('og:url', og.url, og.url ? 'good' : 'warning')}
        ${createAnalysisItem('og:type', og.type || 'Not set', og.type ? 'good' : 'info')}
        ${createAnalysisItem('og:site_name', og.siteName || 'Not set', 'info')}
    `;
    
    ogContainer.innerHTML = ogHtml;
    
    // Twitter Cards
    let twitterHtml = `<span class="status-badge ${twitter.status}">Score: ${twitter.score}%</span>`;
    
    if (twitter.image) {
        twitterHtml += `
            <div class="social-preview">
                <img src="${twitter.image}" alt="Twitter Image" onerror="this.style.display='none'">
                <h5>${twitter.title || 'No title set'}</h5>
                <p>${twitter.description || 'No description set'}</p>
            </div>
        `;
    }
    
    twitterHtml += `
        ${createAnalysisItem('twitter:card', twitter.card, twitter.card ? 'good' : 'warning')}
        ${createAnalysisItem('twitter:title', twitter.title, twitter.title ? 'good' : 'warning')}
        ${createAnalysisItem('twitter:description', twitter.description, twitter.description ? 'good' : 'warning')}
        ${createAnalysisItem('twitter:image', twitter.image, twitter.image ? 'good' : 'warning')}
        ${createAnalysisItem('twitter:site', twitter.site || 'Not set', 'info')}
        ${createAnalysisItem('twitter:creator', twitter.creator || 'Not set', 'info')}
    `;
    
    twitterContainer.innerHTML = twitterHtml;
}

// Display Schema
function displaySchema(schema) {
    const container = document.getElementById('schemaResults');
    
    let html = `
        <div class="links-summary">
            <div class="link-stat">
                <div class="number">${schema.jsonLd.length}</div>
                <div class="label">JSON-LD</div>
            </div>
            <div class="link-stat">
                <div class="number">${schema.microdata.length}</div>
                <div class="label">Microdata</div>
            </div>
            <div class="link-stat">
                <div class="number">${schema.rdfa.length}</div>
                <div class="label">RDFa</div>
            </div>
        </div>
    `;
    
    if (schema.jsonLd.length > 0) {
        html += '<h4>JSON-LD Schemas</h4>';
        schema.jsonLd.forEach(item => {
            html += `
                <div class="schema-item">
                    <div class="type"><i class="fas fa-code"></i> ${item.type}</div>
                    <pre class="schema-code">${JSON.stringify(item.raw, null, 2)}</pre>
                </div>
            `;
        });
    }
    
    if (schema.microdata.length > 0) {
        html += '<h4>Microdata</h4>';
        schema.microdata.forEach(item => {
            html += `
                <div class="schema-item">
                    <div class="type"><i class="fas fa-code"></i> ${item.type}</div>
                </div>
            `;
        });
    }
    
    if (schema.status === 'missing') {
        html += `
            <div class="issue-item warning">
                <i class="fas fa-exclamation-triangle"></i>
                <div>No structured data found. Consider adding JSON-LD schema to improve search visibility.</div>
            </div>
        `;
    }
    
    // Issues
    if (schema.issues.length > 0) {
        html += '<div class="issues-list">';
        schema.issues.forEach(issue => {
            html += createIssueItem(issue);
        });
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Display Links
function displayLinks(links) {
    const container = document.getElementById('linksResults');
    
    let html = `
        <div class="links-summary">
            <div class="link-stat">
                <div class="number">${links.internal.length}</div>
                <div class="label">Internal Links</div>
            </div>
            <div class="link-stat">
                <div class="number">${links.external.length}</div>
                <div class="label">External Links</div>
            </div>
            <div class="link-stat">
                <div class="number">${links.nofollow.length}</div>
                <div class="label">Nofollow Links</div>
            </div>
        </div>
    `;
    
    // Issues
    if (links.issues.length > 0) {
        html += '<div class="issues-list">';
        links.issues.forEach(issue => {
            html += createIssueItem(issue);
        });
        html += '</div>';
    }
    
    // Links without text
    if (links.withoutText.length > 0) {
        html += `
            <h4 style="margin-top: 20px;">Links Without Anchor Text (${links.withoutText.length})</h4>
            <div class="analysis-grid">
        `;
        links.withoutText.slice(0, 10).forEach(link => {
            html += createAnalysisItem('Link', link.href, 'warning');
        });
        if (links.withoutText.length > 10) {
            html += `<p class="meta">And ${links.withoutText.length - 10} more...</p>`;
        }
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Display Images
function displayImages(images) {
    const container = document.getElementById('imagesResults');
    
    const percentage = images.total > 0 
        ? Math.round((images.withAlt / images.total) * 100) 
        : 0;
    
    let html = `
        <div class="images-summary">
            <div class="link-stat">
                <div class="number">${images.total}</div>
                <div class="label">Total Images</div>
            </div>
            <div class="link-stat">
                <div class="number">${images.withAlt}</div>
                <div class="label">With Alt Text</div>
            </div>
            <div class="link-stat">
                <div class="number">${images.withoutAlt}</div>
                <div class="label">Missing Alt</div>
            </div>
            <div class="link-stat">
                <div class="number">${images.lazyLoaded}</div>
                <div class="label">Lazy Loaded</div>
            </div>
        </div>
        
        <div class="analysis-item ${percentage >= 90 ? 'good' : percentage >= 50 ? 'warning' : 'error'}">
            <span class="label">Alt Text Coverage</span>
            <span class="value">${percentage}% of images have alt text</span>
        </div>
    `;
    
    // Issues
    if (images.issues.length > 0) {
        html += '<div class="issues-list">';
        images.issues.forEach(issue => {
            html += createIssueItem(issue);
        });
        html += '</div>';
    }
    
    // List images without alt
    const missingAlt = images.list.filter(img => !img.hasAlt);
    if (missingAlt.length > 0) {
        html += `<h4 style="margin-top: 20px;">Images Missing Alt Attribute</h4><div class="analysis-grid">`;
        missingAlt.slice(0, 10).forEach(img => {
            html += createAnalysisItem('Image', img.src, 'error');
        });
        if (missingAlt.length > 10) {
            html += `<p class="meta">And ${missingAlt.length - 10} more...</p>`;
        }
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Display Performance
function displayPerformance(data) {
    const container = document.getElementById('performanceResults');
    
    const { javascript, inlineStyles, performance, content, mobile } = data;
    
    let html = `
        <div class="images-summary">
            <div class="link-stat">
                <div class="number">${performance.htmlSizeKB}KB</div>
                <div class="label">HTML Size</div>
            </div>
            <div class="link-stat">
                <div class="number">${javascript.totalScripts}</div>
                <div class="label">Scripts</div>
            </div>
            <div class="link-stat">
                <div class="number">${inlineStyles.count}</div>
                <div class="label">Inline Styles</div>
            </div>
            <div class="link-stat">
                <div class="number">${content.wordCount}</div>
                <div class="label">Words</div>
            </div>
        </div>
        
        <h4>JavaScript Analysis</h4>
        ${createAnalysisItem('External Scripts', javascript.externalScripts, 'info')}
        ${createAnalysisItem('Inline Scripts', javascript.inlineScripts, javascript.inlineScripts > 5 ? 'warning' : 'info')}
        ${createAnalysisItem('Async Scripts', javascript.asyncScripts, 'good')}
        ${createAnalysisItem('Defer Scripts', javascript.deferScripts, 'good')}
        ${createAnalysisItem('Render-Blocking', javascript.renderBlocking, javascript.renderBlocking > 0 ? 'warning' : 'good')}
        
        <h4 style="margin-top: 20px;">CSS Analysis</h4>
        ${createAnalysisItem('Inline Style Attributes', inlineStyles.count, inlineStyles.count > 10 ? 'warning' : 'good')}
        ${createAnalysisItem('Style Tags', inlineStyles.styleTags, inlineStyles.styleTags > 3 ? 'warning' : 'good')}
        
        <h4 style="margin-top: 20px;">Resource Hints</h4>
        ${createAnalysisItem('Preconnect', performance.resourceHints.preconnect.length, 'info')}
        ${createAnalysisItem('Prefetch', performance.resourceHints.prefetch.length, 'info')}
        ${createAnalysisItem('Preload', performance.resourceHints.preload.length, 'info')}
        ${createAnalysisItem('DNS Prefetch', performance.resourceHints.dns_prefetch.length, 'info')}
        
        <h4 style="margin-top: 20px;">Content Analysis</h4>
        ${createAnalysisItem('Word Count', content.wordCount, content.wordCount >= 300 ? 'good' : 'warning')}
        ${createAnalysisItem('Paragraphs', content.paragraphs, content.paragraphs > 0 ? 'good' : 'warning')}
        ${createAnalysisItem('Average Words Per Sentence', content.averageWordsPerSentence || 'N/A', 'info')}
    `;
    
    // All issues
    const allIssues = [
        ...javascript.issues,
        ...inlineStyles.issues,
        ...performance.issues,
        ...content.issues,
        ...mobile.issues
    ];
    
    if (allIssues.length > 0) {
        html += '<div class="issues-list" style="margin-top: 20px;">';
        allIssues.forEach(issue => {
            html += createIssueItem(issue);
        });
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Display Security
function displaySecurity(security) {
    const container = document.getElementById('securityResults');
    
    let html = `
        ${createAnalysisItem('HTTPS', security.https ? 'Enabled' : 'Not Enabled', security.https ? 'good' : 'error')}
        
        <h4 style="margin-top: 20px;">Security Headers</h4>
        ${createAnalysisItem('Strict-Transport-Security', security.headers.strictTransportSecurity || 'Not Set', security.headers.strictTransportSecurity ? 'good' : 'warning')}
        ${createAnalysisItem('Content-Security-Policy', security.headers.contentSecurityPolicy ? 'Set' : 'Not Set', security.headers.contentSecurityPolicy ? 'good' : 'info')}
        ${createAnalysisItem('X-Frame-Options', security.headers.xFrameOptions || 'Not Set', security.headers.xFrameOptions ? 'good' : 'info')}
        ${createAnalysisItem('X-Content-Type-Options', security.headers.xContentTypeOptions || 'Not Set', security.headers.xContentTypeOptions ? 'good' : 'info')}
        ${createAnalysisItem('X-XSS-Protection', security.headers.xXssProtection || 'Not Set', 'info')}
    `;
    
    if (security.issues.length > 0) {
        html += '<div class="issues-list">';
        security.issues.forEach(issue => {
            html += createIssueItem(issue);
        });
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Display Recommendations
function displayRecommendations(recommendations) {
    const container = document.getElementById('recommendationsResults');
    
    let html = '';
    
    if (recommendations.high.length > 0) {
        html += `<div class="recommendation-group">
            <h4><i class="fas fa-exclamation-circle" style="color: var(--danger);"></i> High Priority</h4>`;
        recommendations.high.forEach(rec => {
            html += createRecommendationItem(rec, 'high');
        });
        html += '</div>';
    }
    
    if (recommendations.medium.length > 0) {
        html += `<div class="recommendation-group">
            <h4><i class="fas fa-exclamation-triangle" style="color: var(--warning);"></i> Medium Priority</h4>`;
        recommendations.medium.forEach(rec => {
            html += createRecommendationItem(rec, 'medium');
        });
        html += '</div>';
    }
    
    if (recommendations.low.length > 0) {
        html += `<div class="recommendation-group">
            <h4><i class="fas fa-info-circle" style="color: var(--info);"></i> Low Priority</h4>`;
        recommendations.low.forEach(rec => {
            html += createRecommendationItem(rec, 'low');
        });
        html += '</div>';
    }
    
    if (recommendations.totalIssues === 0) {
        html = `
            <div class="analysis-item good">
                <span class="label"><i class="fas fa-check-circle"></i> Great job!</span>
                <span class="value">No major issues found. Your page is well optimized!</span>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

// Helper: Create Analysis Item
function createAnalysisItem(label, value, status, meta = '') {
    const statusIcon = {
        good: 'check-circle',
        warning: 'exclamation-triangle',
        error: 'times-circle',
        missing: 'times-circle',
        info: 'info-circle'
    };
    
    return `
        <div class="analysis-item ${status}">
            <span class="label">
                <i class="fas fa-${statusIcon[status] || 'circle'}"></i>
                ${label}
            </span>
            <span class="value">${value || '<em>Not set</em>'}</span>
            ${meta ? `<span class="meta">${meta}</span>` : ''}
        </div>
    `;
}

// Helper: Create Issue Item
function createIssueItem(issue) {
    const icon = {
        error: 'times-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    
    return `
        <div class="issue-item ${issue.type}">
            <i class="fas fa-${icon[issue.type]}"></i>
            <div>${issue.message}</div>
        </div>
    `;
}

// Helper: Create Recommendation Item
function createRecommendationItem(rec, priority) {
    return `
        <div class="recommendation-item ${priority}">
            <div>
                <div class="category">${rec.category}</div>
                <div class="issue">${rec.issue}</div>
                <div class="fix"><strong>Fix:</strong> ${rec.recommendation}</div>
            </div>
        </div>
    `;
}

// Helper: Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Handle Tab Click
function handleTabClick(e) {
    const tabId = e.currentTarget.dataset.tab;
    
    // Update active tab button
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    e.currentTarget.classList.add('active');
    
    // Update active tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`tab-${tabId}`).classList.add('active');
}