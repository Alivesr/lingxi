import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "home",
      component: HomeView,
      meta: {
        title: "首页",
      },
    },
    {
      path: "/analysis",
      name: "analysis",
      component: () => import("../views/CodeAnalysisView.vue"),
      meta: {
        title: "代码分析",
      },
    },
    {
      path: "/visualization",
      name: "visualization",
      component: () => import("../views/VisualizationView.vue"),
      meta: {
        title: "知识图谱",
      },
    },
    {
      path: "/documentation",
      name: "documentation",
      component: () => import("../views/DocumentationView.vue"),
      meta: {
        title: "文档生成",
      },
    },
    {
      path: "/security",
      name: "security",
      component: () => import("../views/SecurityView.vue"),
      meta: {
        title: "安全检测",
      },
    },
  ],
});

// 路由守卫 - 设置页面标题
router.beforeEach((to, from, next) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} - 代码灵犀`;
  }
  next();
});

export default router;
