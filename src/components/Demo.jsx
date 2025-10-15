import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";

import { copy, linkIcon, loader, tick } from "../assets";
import { useLazyGetSummaryQuery } from "../services/article";

const Demo = () => {
  const [article, setArticle] = useState({
    url: "",
    summary: "",
  });
  const [allArticles, setAllArticles] = useState([]);
  const [copied, setCopied] = useState("");
  const [summaryLength, setSummaryLength] = useState(3);
  const [searchTerm, setSearchTerm] = useState("");

  // RTK lazy query
  const [getSummary, { error, isFetching }] = useLazyGetSummaryQuery();

  // Load data from localStorage on mount
  useEffect(() => {
    const articlesFromLocalStorage = JSON.parse(
      localStorage.getItem("articles")
    );

    if (articlesFromLocalStorage) {
      setAllArticles(articlesFromLocalStorage);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const existingArticle = allArticles.find(
      (item) => item.url === article.url
    );

    if (existingArticle) {
      setArticle(existingArticle);
      toast.success("Loaded from history!");
      return;
    }

    toast.loading("Generating summary...", { id: "summary" });
    
    const { data } = await getSummary({ 
      articleUrl: article.url,
      length: summaryLength 
    });
    
    if (data?.summary) {
      const newArticle = { ...article, summary: data.summary };
      const updatedAllArticles = [newArticle, ...allArticles];

      // update state and local storage
      setArticle(newArticle);
      setAllArticles(updatedAllArticles);
      localStorage.setItem("articles", JSON.stringify(updatedAllArticles));
      
      toast.success("Summary generated!", { id: "summary" });
    } else {
      toast.error("Failed to generate summary", { id: "summary" });
    }
  };

  // copy the url and toggle the icon for user feedback
  const handleCopy = (copyUrl) => {
    setCopied(copyUrl);
    navigator.clipboard.writeText(copyUrl);
    toast.success("URL copied to clipboard!");
    setTimeout(() => setCopied(false), 3000);
  };

  // copy the summary to clipboard
  const handleCopySummary = () => {
    if (article.summary) {
      navigator.clipboard.writeText(article.summary);
      toast.success("Summary copied to clipboard!");
    }
  };

  // delete individual article
  const handleDelete = (urlToDelete) => {
    const updatedArticles = allArticles.filter(
      (item) => item.url !== urlToDelete
    );
    setAllArticles(updatedArticles);
    localStorage.setItem("articles", JSON.stringify(updatedArticles));
    
    if (article.url === urlToDelete) {
      setArticle({ url: "", summary: "" });
    }
    
    toast.success("Article deleted!");
  };

  // clear all history
  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all history?")) {
      setAllArticles([]);
      setArticle({ url: "", summary: "" });
      localStorage.removeItem("articles");
      toast.success("History cleared!");
    }
  };

  const handleKeyDown = (e) => {
    if (e.keyCode === 13) {
      handleSubmit(e);
    }
  };

  // Filter articles based on search term
  const filteredArticles = allArticles.filter((item) =>
    item.url.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <section className='mt-16 w-full max-w-xl'>
      {/* Search */}
      <div className='flex flex-col w-full gap-2'>
        {/* Summary Length Selector */}
        <div className='flex items-center gap-3 mb-2'>
          <label className='text-sm font-satoshi font-semibold text-gray-700 dark:text-gray-300'>
            Summary Length:
          </label>
          <select
            value={summaryLength}
            onChange={(e) => setSummaryLength(Number(e.target.value))}
            className='rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm font-satoshi text-gray-700 dark:text-gray-300 focus:border-black dark:focus:border-white focus:outline-none'
          >
            <option value={1}>Short</option>
            <option value={3}>Medium</option>
            <option value={5}>Long</option>
          </select>
        </div>

        <form
          className='relative flex justify-center items-center'
          onSubmit={handleSubmit}
        >
          <img
            src={linkIcon}
            alt='link-icon'
            className='absolute left-0 my-2 ml-3 w-5 dark:invert'
          />

          <input
            type='url'
            placeholder='Paste the article link'
            value={article.url}
            onChange={(e) => setArticle({ ...article, url: e.target.value })}
            onKeyDown={handleKeyDown}
            required
            className='url_input peer' // When you need to style an element based on the state of a sibling element, mark the sibling with the peer class, and use peer-* modifiers to style the target element
          />
          <button
            type='submit'
            className='submit_btn peer-focus:border-gray-700 peer-focus:text-gray-700 '
          >
            <p>↵</p>
          </button>
        </form>

        {/* Browse History */}
        {allArticles.length > 0 && (
          <div className='flex flex-col gap-2 mt-4'>
            <div className='flex justify-between items-center'>
              <h3 className='font-satoshi font-semibold text-gray-700 dark:text-gray-300 text-sm'>
                History ({allArticles.length})
              </h3>
              <button
                onClick={handleClearAll}
                className='text-xs font-satoshi text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors'
              >
                Clear All
              </button>
            </div>
            
            {/* Search Input */}
            <input
              type='text'
              placeholder='Search history...'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className='block w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 py-2 px-3 text-sm font-satoshi text-gray-700 dark:text-gray-300 focus:border-black dark:focus:border-white focus:outline-none'
            />

            <div className='flex flex-col gap-1 max-h-60 overflow-y-auto'>
              {filteredArticles.length > 0 ? (
                filteredArticles.reverse().map((item, index) => (
                  <div
                    key={`link-${index}`}
                    className='link_card'
                  >
                    <div className='copy_btn' onClick={(e) => {
                      e.stopPropagation();
                      handleCopy(item.url);
                    }}>
                      <img
                        src={copied === item.url ? tick : copy}
                        alt={copied === item.url ? "tick_icon" : "copy_icon"}
                        className='w-[40%] h-[40%] object-contain'
                      />
                    </div>
                    <p 
                      onClick={() => setArticle(item)}
                      className='flex-1 font-satoshi text-blue-700 dark:text-blue-400 font-medium text-sm truncate cursor-pointer'
                    >
                      {item.url}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(item.url);
                      }}
                      className='text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors'
                      aria-label='Delete article'
                    >
                      <svg
                        className='w-5 h-5'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
                        />
                      </svg>
                    </button>
                  </div>
                ))
              ) : (
                <p className='text-sm text-gray-500 dark:text-gray-400 text-center py-4'>
                  No articles found
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Display Result */}
      <div className='my-10 max-w-full flex justify-center items-center'>
        {isFetching ? (
          <img src={loader} alt='loader' className='w-20 h-20 object-contain dark:invert' />
        ) : error ? (
          <p className='font-inter font-bold text-black dark:text-white text-center'>
            Well, that wasn't supposed to happen...
            <br />
            <span className='font-satoshi font-normal text-gray-700 dark:text-gray-300'>
              {error?.data?.error}
            </span>
          </p>
        ) : (
          article.summary && (
            <div className='flex flex-col gap-3'>
              <div className='flex justify-between items-center'>
                <h2 className='font-satoshi font-bold text-gray-600 dark:text-gray-300 text-xl'>
                  Article <span className='blue_gradient'>Summary</span>
                </h2>
                <button
                  onClick={handleCopySummary}
                  className='flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm font-satoshi text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
                >
                  <svg
                    className='w-4 h-4'
                    fill='none'
                    stroke='currentColor'
                    viewBox='0 0 24 24'
                  >
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={2}
                      d='M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z'
                    />
                  </svg>
                  Copy
                </button>
              </div>
              <div className='summary_box'>
                <p className='font-inter font-medium text-sm text-gray-700 dark:text-gray-300'>
                  {article.summary}
                </p>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
};

export default Demo;
