/* 只拼接题干、带标签的选项和追问；不读取答案或解析。 */
(function(root) {
  'use strict';
  function plainHtml(value) {
    var el = document.createElement('div');
    el.innerHTML = String(value == null ? '' : value)
      .replace(/<br\s*\/?\s*>/gi, '\n')
      .replace(/<\/(p|div|pre|li)>/gi, '\n');
    return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  function build(question, followup) {
    var ask = String(followup || '').trim();
    if (!ask) return null;
    var lines = [ask, '题目：' + plainHtml(question.question)];
    if (Array.isArray(question.options)) {
      question.options.forEach(function(option, index) {
        lines.push(String.fromCharCode(65 + index) + '. ' + plainHtml(option));
      });
    }
    return lines.join('  ').replace(/\s+/g, ' ');
  }
  root.LearningSearch = {build: build};
})(typeof window === 'undefined' ? globalThis : window);
