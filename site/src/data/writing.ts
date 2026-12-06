// Blog series and tutorials, linked to their pages on the classic site.
export type Post = { title: string; desc: string; href: string };
export const writing: { title: string; blurb: string; href: string; posts: Post[] }[] = [
 {
  "title": "Google Summer of Code 2019",
  "blurb": "How I got into GSoC with Django, how I wrote the proposal, and the formset features I shipped over the summer.",
  "href": "/classic/blog/gsoc",
  "posts": [
   {
    "title": "How I got selected for GSoC 2019",
    "desc": "This blog focuses on how I prepared for GSoC, What all things I followed, best practices which...",
    "href": "/classic/gsoc/2019/06/05/selection.html"
   },
   {
    "title": "How to write a GSoC proposal",
    "desc": "A proposal may be the deciding factor whether you are selected or not.",
    "href": "/classic/gsoc/2019/06/06/proposal.html"
   },
   {
    "title": "About My Project: Formset Improvement",
    "desc": "More on what I worked on for my GSoC 2019",
    "href": "/classic/gsoc/2019/06/07/about.html"
   },
   {
    "title": "GSoC Task 1: Documenting an absurd behaviour in the InlineModelAdmin",
    "desc": "A small documentation ticket, but a big learning ticket.",
    "href": "/classic/gsoc/2019/06/08/task1.html"
   },
   {
    "title": "GSoC Task 2: Pass custom arguments to forms in formset",
    "desc": "This task aimed at providing more freedom to the user by allowing them to pass custom...",
    "href": "/classic/gsoc/2019/06/09/task2.html"
   },
   {
    "title": "GSoC Task 3: Declarative syntax for Formsets",
    "desc": "Enabling the powerful declarative syntax of the Django models to work with formsets maybe the...",
    "href": "/classic/gsoc/2019/06/11/task3.html"
   },
   {
    "title": "GSoC Task 4: Pagination for formset",
    "desc": "The idea was to have pagination natively built-in into the formsets.",
    "href": "/classic/gsoc/2019/06/12/task4.html"
   },
   {
    "title": "GSoC Task 6: Edit Only mode for ModelFormset",
    "desc": "This enables the formsets to be used as a tool to modify multiple models at once without...",
    "href": "/classic/gsoc/2019/06/13/task5.html"
   },
   {
    "title": "GSoC Task 7: Allow swapping of model's pk values",
    "desc": "Instead of creating a new object while the pk's are swapped the idea was to check for such...",
    "href": "/classic/gsoc/2019/06/14/task6.html"
   },
   {
    "title": "My Experience with GSoC",
    "desc": "So finally was it worth....?",
    "href": "/classic/gsoc/2019/06/15/exp.html"
   }
  ]
 },
 {
  "title": "Tutorials",
  "blurb": "Step-by-step guides I wrote for students and friends, from dual-booting Ubuntu to a first look at reinforcement learning.",
  "href": "/classic/blog/tutorial",
  "posts": [
   {
    "title": "Ubuntu Installation",
    "desc": "This tutorial will help you to dual boot your computer.",
    "href": "/classic/tutorial/2019/06/03/ubuntu.html"
   },
   {
    "title": "Web Development",
    "desc": "This tutorial will help you to learn the basic skills in full-stack website development.",
    "href": "/classic/tutorial/2019/06/05/webdev.html"
   },
   {
    "title": "Beginners Guide to Re-enforcement Learning",
    "desc": "This tutorial will help you to learn the basics RL, how it is useful, along with a real-life...",
    "href": "/classic/tutorial/2019/11/04/rl.html"
   },
   {
    "title": "Connect your phone wirelessly to PC",
    "desc": "A step-by-step guide to help you connect your android phones to Windows PC without a cable",
    "href": "/classic/tutorial/2021/05/19/ftpdrive.html"
   }
  ]
 }
];
